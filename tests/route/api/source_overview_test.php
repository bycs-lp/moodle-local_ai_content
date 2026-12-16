<?php
// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

namespace local_ai_content\route\api;

use GuzzleHttp\Psr7\Utils;
use local_ai_content\local\source;
use local_ai_content\tests\route\api_route_testcase;
use Psr\Http\Message\ResponseInterface;

/**
 * Tests for the routes of the source overview of a course.
 *
 * @package    local_ai_content
 * @category   test
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[\PHPUnit\Framework\Attributes\CoversClass(source_overview::class)]
final class source_overview_test extends api_route_testcase {
    /** @var \stdClass The course. */
    private \stdClass $course;

    /** @var int The id of the course context. */
    private int $contextid;

    /** @var \stdClass A page of the course. */
    private \stdClass $page;

    /** @var source Shared document source of the course. */
    private source $document;

    #[\Override]
    protected function setUp(): void {
        parent::setUp();
        $this->resetAfterTest();
        $this->add_class_routes_to_route_loader(source_overview::class);

        $generator = $this->getDataGenerator();
        $this->course = $generator->create_course();
        $this->contextid = \core\context\course::instance($this->course->id)->id;
        $this->page = $generator->create_module('page', ['course' => $this->course->id]);
        /** @var \local_ai_content_generator $aicontentgenerator */
        $aicontentgenerator = $generator->get_plugin_generator('local_ai_content');
        $this->document = $aicontentgenerator->create_source(['contextid' => $this->contextid, 'name' => 'Document']);
        $this->setUser($generator->create_and_enrol($this->course, 'editingteacher'));
    }

    /**
     * Send a PATCH request changing the source overview.
     *
     * @param array $body The request body.
     * @return ResponseInterface The response.
     */
    private function patch_overview(array $body): ResponseInterface {
        return $this->process_api_request(
            'PATCH',
            "/contexts/{$this->contextid}/source-overview",
            body: Utils::streamFor(json_encode($body)),
        );
    }

    /**
     * The overview lists the activities and documents of the course.
     */
    public function test_get_source_overview(): void {
        $response = $this->process_api_request('GET', "/contexts/{$this->contextid}/source-overview");

        $this->assert_valid_response($response);
        $payload = $this->decode_response($response);
        $this->assertSame($this->contextid, $payload->courseContextId);
        $this->assertGreaterThan(0, $payload->pollIntervalSeconds);
        $this->assertSame([(int) $this->page->cmid], array_column($payload->modules, 'cmId'));
        $this->assertSame([$this->document->get_id()], array_column($payload->courseDocuments, 'id'));
    }

    /**
     * Activities and documents are shared and stop being shared in one request.
     */
    public function test_update_source_overview(): void {
        $response = $this->patch_overview([
            'modules' => [['cmId' => $this->page->cmid, 'enabled' => true]],
            'documents' => [['id' => $this->document->get_id(), 'enabled' => false]],
        ]);

        $this->assert_valid_response($response);
        $payload = $this->decode_response($response);
        $this->assertTrue($payload->modules[0]->enabled);
        $this->assertFalse($payload->courseDocuments[0]->enabled);
        $this->assertFalse(source::get_record(['id' => $this->document->get_id()])->get_enabled());
    }

    /**
     * Entries without sharing state are answered with 422, unknown activities with 404; nothing is changed.
     */
    public function test_update_source_overview_with_invalid_entry(): void {
        $response = $this->patch_overview(['documents' => [['id' => $this->document->get_id()]]]);
        $this->assert_valid_response($response, 422);
        $this->assertSame('documents.enabled', $this->decode_response($response)->details[0]->field);

        $response = $this->patch_overview([
            'documents' => [['id' => $this->document->get_id(), 'enabled' => false]],
            'modules' => [['cmId' => $this->page->cmid + 1000, 'enabled' => true]],
        ]);
        $this->assert_not_found_response($response);
        $this->assertTrue(source::get_record(['id' => $this->document->get_id()])->get_enabled());
    }

    /**
     * Activities whose content cannot be read (here a file of an unsupported type) are not listed and cannot be shared;
     * already shared ones stay listed, so they can stop being shared.
     */
    public function test_unsupported_activity(): void {
        $resource = $this->getDataGenerator()->create_module(
            'resource',
            ['course' => $this->course->id, 'defaultfilename' => 'notes.xyz'],
        );

        $payload = $this->decode_response($this->process_api_request('GET', "/contexts/{$this->contextid}/source-overview"));
        $this->assertSame([(int) $this->page->cmid], array_column($payload->modules, 'cmId'));

        $response = $this->patch_overview(['modules' => [['cmId' => $resource->cmid, 'enabled' => true]]]);
        $this->assert_valid_response($response, 422);
        $this->assertSame('modules.cmId', $this->decode_response($response)->details[0]->field);
        $this->assertNull(source::get_record(['cmid' => $resource->cmid]));

        /** @var \local_ai_content_generator $aicontentgenerator */
        $aicontentgenerator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $aicontentgenerator->create_source([
            'contextid' => $this->contextid,
            'sourcetype' => source::TYPE_MODULE,
            'cmid' => $resource->cmid,
        ]);
        $payload = $this->decode_response($this->process_api_request('GET', "/contexts/{$this->contextid}/source-overview"));
        $this->assertSame([(int) $this->page->cmid, (int) $resource->cmid], array_column($payload->modules, 'cmId'));
        // The shared activity is marked as not readable, so it is not offered for indexing.
        $this->assertSame([true, false], array_column($payload->modules, 'readable'));

        $response = $this->patch_overview(['modules' => [['cmId' => $resource->cmid, 'enabled' => false]]]);
        $this->assert_valid_response($response);
        $this->assertSame([(int) $this->page->cmid], array_column($this->decode_response($response)->modules, 'cmId'));
    }

    /**
     * Students may not manage the sources.
     */
    public function test_get_source_overview_without_capability(): void {
        $this->setUser($this->getDataGenerator()->create_and_enrol($this->course, 'student'));

        $response = $this->process_api_request('GET', "/contexts/{$this->contextid}/source-overview");

        $this->assert_access_denied_response($response);
    }
}
