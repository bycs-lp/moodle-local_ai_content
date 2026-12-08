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
 * Tests for the routes of the single sources managed in a course.
 *
 * @package    local_ai_content
 * @category   test
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[\PHPUnit\Framework\Attributes\CoversClass(sources::class)]
#[\PHPUnit\Framework\Attributes\CoversClass(\local_ai_content\route\parameters\path_source::class)]
#[\PHPUnit\Framework\Attributes\CoversClass(\local_ai_content\route\responses\validation_failed_response::class)]
final class sources_test extends api_route_testcase {
    /** @var \stdClass The course. */
    private \stdClass $course;

    /** @var int The id of the course context. */
    private int $contextid;

    /** @var \stdClass Editing teacher of the course. */
    private \stdClass $teacher;

    /** @var source Document source of the course. */
    private source $document;

    /** @var source Activity source of the course. */
    private source $modulesource;

    #[\Override]
    protected function setUp(): void {
        parent::setUp();
        $this->resetAfterTest();
        $this->add_class_routes_to_route_loader(sources::class);

        $generator = $this->getDataGenerator();
        $this->course = $generator->create_course();
        $this->contextid = \core\context\course::instance($this->course->id)->id;
        $this->teacher = $generator->create_and_enrol($this->course, 'editingteacher');
        $page = $generator->create_module('page', ['course' => $this->course->id]);
        /** @var \local_ai_content_generator $aicontentgenerator */
        $aicontentgenerator = $generator->get_plugin_generator('local_ai_content');
        $this->document = $aicontentgenerator->create_source(['contextid' => $this->contextid, 'name' => 'Old name']);
        $this->modulesource = $aicontentgenerator->create_source([
            'contextid' => $this->contextid,
            'sourcetype' => source::TYPE_MODULE,
            'cmid' => $page->cmid,
            'name' => 'Page',
        ]);
        $this->setUser($this->teacher);
    }

    /**
     * Send a request with a JSON body.
     *
     * @param string $method The HTTP method.
     * @param string $path The path below the API base of the plugin.
     * @param array $body The request body.
     * @return ResponseInterface The response.
     */
    private function send_json(string $method, string $path, array $body): ResponseInterface {
        return $this->process_api_request($method, $path, body: Utils::streamFor(json_encode($body)));
    }

    /**
     * Creating a document answers with 201, the location of the document and its representation.
     */
    public function test_create_source(): void {
        $response = $this->send_json('POST', "/contexts/{$this->contextid}/sources", [
            'scope' => 'course',
            'name' => 'New document',
            'content' => 'Content',
        ]);

        $this->assert_valid_response($response, 201);
        $payload = $this->decode_response($response);
        $this->assertSame('New document', $payload->name);
        $this->assertSame(source::TYPE_DOCUMENT, $payload->sourceType);
        $this->assertTrue($payload->canEdit);
        // The route loader of the tests adds the routes without component path.
        $this->assertStringEndsWith(
            "/api/rest/v2/contexts/{$this->contextid}/sources/{$payload->id}",
            $response->getHeaderLine('Location'),
        );

        $response = $this->process_api_request('GET', "/contexts/{$this->contextid}/sources/{$payload->id}");
        $this->assert_valid_response($response);
        $this->assertSame('Content', $this->decode_response($response)->content);
    }

    /**
     * Data provider for test_create_source_with_invalid_field.
     *
     * @return array Datasets with the request body and the field reported as invalid.
     */
    public static function create_source_with_invalid_field_provider(): array {
        return [
            'missing name' => ['body' => ['scope' => 'course'], 'field' => 'name', 'code' => 'fieldrequired'],
            'empty name' => ['body' => ['scope' => 'course', 'name' => ' '], 'field' => 'name', 'code' => 'fieldrequired'],
            'missing scope' => ['body' => ['name' => 'Name'], 'field' => 'scope', 'code' => 'fieldrequired'],
            'unknown scope' => ['body' => ['scope' => 'other', 'name' => 'Name'], 'field' => 'scope', 'code' => 'fieldinvalid'],
        ];
    }

    /**
     * Invalid fields of a new document are answered with 422 and the field details.
     *
     * @param array $body The request body.
     * @param string $field The field reported as invalid.
     * @param string $code The code of the validation failure.
     */
    #[\PHPUnit\Framework\Attributes\DataProvider('create_source_with_invalid_field_provider')]
    public function test_create_source_with_invalid_field(array $body, string $field, string $code): void {
        $response = $this->send_json('POST', "/contexts/{$this->contextid}/sources", $body);

        $this->assert_valid_response($response, 422);
        $details = $this->decode_response($response)->details;
        $this->assertSame($field, $details[0]->field);
        $this->assertSame($code, $details[0]->code);
    }

    /**
     * A document created from a file has the file and gets its content from the file when it is indexed.
     */
    public function test_create_source_from_file(): void {
        /** @var \local_ai_content_generator $generator */
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $response = $this->send_json('POST', "/contexts/{$this->contextid}/sources", [
            'scope' => 'course',
            'name' => 'Notes',
            'draftItemId' => $generator->create_draft_file('notes.txt', 'Text of the file'),
        ]);

        $this->assert_valid_response($response, 201);
        $payload = $this->decode_response($response);
        $this->assertSame('notes.txt', $payload->fileName);
        $this->assertStringContainsString("/local_ai_content/document/{$payload->id}/notes.txt", $payload->fileUrl);
        $this->assertSame('', $payload->content);
    }

    /**
     * A document cannot get a content and a file at the same time, and the content of a document with a file is read-only.
     */
    public function test_content_of_source_with_file(): void {
        /** @var \local_ai_content_generator $generator */
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $response = $this->send_json('POST', "/contexts/{$this->contextid}/sources", [
            'scope' => 'course',
            'name' => 'Notes',
            'content' => 'Content',
            'draftItemId' => $generator->create_draft_file('notes.txt', 'Text of the file'),
        ]);
        $this->assert_valid_response($response, 422);
        $this->assertSame('fieldreadonly', $this->decode_response($response)->details[0]->code);

        $response = $this->send_json('PATCH', "/contexts/{$this->contextid}/sources/{$this->document->get_id()}", [
            'draftItemId' => $generator->create_draft_file('other.txt', 'Other text'),
        ]);
        $this->assert_valid_response($response);
        $this->assertSame('other.txt', $this->decode_response($response)->fileName);

        $response = $this->send_json(
            'PATCH',
            "/contexts/{$this->contextid}/sources/{$this->document->get_id()}",
            ['content' => 'New content'],
        );
        $this->assert_valid_response($response, 422);
        $this->assertSame('content', $this->decode_response($response)->details[0]->field);
    }

    /**
     * An empty draft area is answered with 422.
     */
    public function test_create_source_without_file(): void {
        $response = $this->send_json('POST', "/contexts/{$this->contextid}/sources", [
            'scope' => 'course',
            'name' => 'Notes',
            'draftItemId' => file_get_unused_draft_itemid(),
        ]);

        $this->assert_valid_response($response, 422);
        $details = $this->decode_response($response)->details;
        $this->assertSame('draftItemId', $details[0]->field);
        $this->assertSame('fieldrequired', $details[0]->code);
    }

    /**
     * The given fields of a document are updated, the others are kept.
     */
    public function test_update_source(): void {
        $response = $this->send_json(
            'PATCH',
            "/contexts/{$this->contextid}/sources/{$this->document->get_id()}",
            ['name' => 'New name'],
        );

        $this->assert_valid_response($response);
        $this->assertSame('New name', $this->decode_response($response)->name);
        $this->assertSame('New name', source::get_record(['id' => $this->document->get_id()])->get_name());
    }

    /**
     * The fields of an activity source are read from the activity, so changing them is answered with 422.
     */
    public function test_update_activity_source(): void {
        $response = $this->send_json(
            'PATCH',
            "/contexts/{$this->contextid}/sources/{$this->modulesource->get_id()}",
            ['name' => 'New name'],
        );

        $this->assert_valid_response($response, 422);
        $this->assertSame('fieldreadonly', $this->decode_response($response)->details[0]->code);
        $this->assertSame('Page', source::get_record(['id' => $this->modulesource->get_id()])->get_name());
    }

    /**
     * A document is deleted, an activity source cannot be deleted.
     */
    public function test_delete_source(): void {
        $response = $this->process_api_request('DELETE', "/contexts/{$this->contextid}/sources/{$this->document->get_id()}");
        $this->assert_valid_response($response, 204);
        $this->assertNull(source::get_record(['id' => $this->document->get_id()]));

        $response = $this->process_api_request('DELETE', "/contexts/{$this->contextid}/sources/{$this->modulesource->get_id()}");
        $this->assert_access_denied_response($response);
        $this->assertNotNull(source::get_record(['id' => $this->modulesource->get_id()]));
    }

    /**
     * An unknown source id and a source of another course result in a not found response.
     */
    public function test_source_not_found(): void {
        $unknownsourceid = $this->document->get_id() + 1000;
        $response = $this->process_api_request('DELETE', "/contexts/{$this->contextid}/sources/{$unknownsourceid}");
        $this->assert_not_found_response($response);

        $othercourse = $this->getDataGenerator()->create_course();
        $this->getDataGenerator()->enrol_user($this->teacher->id, $othercourse->id, 'editingteacher');
        $othercontextid = \core\context\course::instance($othercourse->id)->id;
        $response = $this->process_api_request('GET', "/contexts/{$othercontextid}/sources/{$this->document->get_id()}");
        $this->assert_not_found_response($response);
    }

    /**
     * Students may not read the sources.
     */
    public function test_get_source_without_capability(): void {
        $this->setUser($this->getDataGenerator()->create_and_enrol($this->course, 'student'));

        $response = $this->process_api_request('GET', "/contexts/{$this->contextid}/sources/{$this->document->get_id()}");

        $this->assert_access_denied_response($response);
    }

    /**
     * The chunks can only be sorted by their position.
     */
    public function test_get_indexed_chunks_with_unknown_sort(): void {
        $response = $this->process_api_request(
            'GET',
            "/contexts/{$this->contextid}/sources/{$this->document->get_id()}/indexed-chunks?sort=name",
        );

        $this->assert_valid_response($response, 422);
        $this->assertSame('sort', $this->decode_response($response)->details[0]->field);
    }
}
