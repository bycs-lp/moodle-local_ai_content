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

use core\tests\router\route_testcase;
use GuzzleHttp\Psr7\Utils;
use local_ai_content\local\source;

/**
 * Tests for the source management routes addressing a single source.
 *
 * @package    local_ai_content
 * @category   test
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[\PHPUnit\Framework\Attributes\CoversClass(source_management::class)]
#[\PHPUnit\Framework\Attributes\CoversClass(\local_ai_content\route\parameters\path_source::class)]
final class source_management_test extends route_testcase {
    /** @var \stdClass The course. */
    private \stdClass $course;

    /** @var \stdClass Editing teacher of the course. */
    private \stdClass $teacher;

    /** @var source Document source of the course. */
    private source $document;

    #[\Override]
    protected function setUp(): void {
        parent::setUp();
        $this->add_class_routes_to_route_loader(source_management::class);

        $generator = $this->getDataGenerator();
        $this->course = $generator->create_course();
        $this->teacher = $generator->create_and_enrol($this->course, 'editingteacher');
        /** @var \local_ai_content_generator $aicontentgenerator */
        $aicontentgenerator = $generator->get_plugin_generator('local_ai_content');
        $this->document = $aicontentgenerator->create_source([
            'contextid' => \context_course::instance($this->course->id)->id,
            'name' => 'Old name',
        ]);
    }

    /**
     * The source of the path is passed to the route, so the document is updated.
     */
    public function test_update_document_source(): void {
        $this->resetAfterTest();
        $this->setUser($this->teacher);
        $contextid = \context_course::instance($this->course->id)->id;

        $response = $this->process_api_request(
            'PATCH',
            "/contexts/{$contextid}/document-sources/{$this->document->get_id()}",
            body: Utils::streamFor(json_encode(['name' => 'New name'])),
        );

        $this->assert_valid_response($response);
        $this->assertSame('New name', source::get_record(['id' => $this->document->get_id()])->get_name());
    }

    /**
     * An unknown source id in the path results in a not found response.
     */
    public function test_delete_unknown_document_source(): void {
        $this->resetAfterTest();
        $this->setUser($this->teacher);
        $contextid = \context_course::instance($this->course->id)->id;
        $unknownsourceid = $this->document->get_id() + 1000;

        $response = $this->process_api_request('DELETE', "/contexts/{$contextid}/document-sources/{$unknownsourceid}");

        $this->assert_not_found_response($response);
        $this->assertNotNull(source::get_record(['id' => $this->document->get_id()]));
    }
}
