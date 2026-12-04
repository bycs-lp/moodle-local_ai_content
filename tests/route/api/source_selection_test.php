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

/**
 * Tests for the source selection routes.
 *
 * @package    local_ai_content
 * @category   test
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[\PHPUnit\Framework\Attributes\CoversClass(source_selection::class)]
#[\PHPUnit\Framework\Attributes\CoversClass(\local_ai_content\route\parameters\path_context::class)]
final class source_selection_test extends route_testcase {
    /** @var \stdClass The course. */
    private \stdClass $course;

    /** @var \stdClass Editing teacher of the course. */
    private \stdClass $teacher;

    /** @var \stdClass Student of the course. */
    private \stdClass $student;

    /** @var int Id of a course document source without index. */
    private int $documentid;

    #[\Override]
    protected function setUp(): void {
        parent::setUp();
        $this->add_class_routes_to_route_loader(source_selection::class);

        $generator = $this->getDataGenerator();
        $this->course = $generator->create_course();
        $this->teacher = $generator->create_and_enrol($this->course, 'editingteacher');
        $this->student = $generator->create_and_enrol($this->course, 'student');
        /** @var \local_ai_content_generator $aicontentgenerator */
        $aicontentgenerator = $generator->get_plugin_generator('local_ai_content');
        $this->documentid = $aicontentgenerator->create_source([
            'contextid' => \context_course::instance($this->course->id)->id,
            'content' => 'Content of the course document.',
        ])->get_id();
    }

    /**
     * Send a PUT request saving the source selection of the course.
     *
     * @param array $selectedsources The selected sources as list of ['id' => …, 'mode' => …], may be invalid to test the
     *  validation.
     * @return \Psr\Http\Message\ResponseInterface The response.
     */
    private function put_selection(array $selectedsources): \Psr\Http\Message\ResponseInterface {
        $contextid = \context_course::instance($this->course->id)->id;
        return $this->process_api_request(
            'PUT',
            "/contexts/{$contextid}/source-selections",
            body: Utils::streamFor(json_encode(['selectedSources' => $selectedsources])),
        );
    }

    /**
     * A teacher saves a selection, a student reads it but may not change it.
     */
    public function test_save_and_get_source_selection(): void {
        $this->resetAfterTest();
        $contextid = \context_course::instance($this->course->id)->id;
        $expected = [(object) ['id' => $this->documentid, 'mode' => 'full']];

        $this->setUser($this->teacher);
        // The document has no index, so it can only be selected with its complete content: the search mode is dropped.
        $response = $this->put_selection([['id' => $this->documentid, 'mode' => 'search']]);
        $this->assert_valid_response($response);
        $this->assertSame([], $this->decode_response($response)->selectedSources);

        $response = $this->put_selection([['id' => $this->documentid, 'mode' => 'full']]);
        $this->assert_valid_response($response);
        $this->assertEquals($expected, $this->decode_response($response)->selectedSources);

        $this->setUser($this->student);
        $response = $this->process_api_request('GET', "/contexts/{$contextid}/source-selections");
        $this->assert_valid_response($response);
        $payload = $this->decode_response($response);
        $this->assertFalse($payload->canSelect);
        $this->assertEquals($expected, $payload->selectedSources);
        $this->assertSame([$this->documentid], array_column($payload->courseDocuments, 'id'));

        $this->assert_access_denied_response($this->put_selection([]));
    }

    /**
     * Data provider for test_save_source_selection_with_invalid_entry.
     *
     * @return array Datasets with an invalid entry of the selected sources, the expected HTTP status and, for validation
     *  failures, the failed field.
     */
    public static function save_source_selection_with_invalid_entry_provider(): array {
        return [
            // The router rejects values not matching the schema of the request body as malformed.
            'id is no integer' => ['entry' => ['id' => 'abc', 'mode' => 'full'], 'status' => 400, 'field' => null],
            'unknown mode' => ['entry' => ['id' => 1, 'mode' => 'unknown'], 'status' => 422, 'field' => 'selectedSources.mode'],
            'missing mode' => ['entry' => ['id' => 1], 'status' => 422, 'field' => 'selectedSources.mode'],
            'missing id' => ['entry' => ['mode' => 'full'], 'status' => 422, 'field' => 'selectedSources.id'],
        ];
    }

    /**
     * Invalid entries of the selected sources are rejected.
     *
     * @param array $entry The invalid entry.
     * @param int $status The expected HTTP status.
     * @param ?string $field The field reported as invalid, null if the request is rejected as malformed.
     */
    #[\PHPUnit\Framework\Attributes\DataProvider('save_source_selection_with_invalid_entry_provider')]
    public function test_save_source_selection_with_invalid_entry(array $entry, int $status, ?string $field): void {
        $this->resetAfterTest();
        $this->setUser($this->teacher);

        $response = $this->put_selection([$entry]);

        $this->assertSame($status, $response->getStatusCode());
        if ($field !== null) {
            $this->assertSame($field, $this->decode_response($response)->details[0]->field);
        }
    }

    /**
     * Users who are not enrolled in the course get no access to its selection.
     */
    public function test_get_source_selection_without_course_access(): void {
        $this->resetAfterTest();
        $contextid = \context_course::instance($this->course->id)->id;

        $this->setUser($this->getDataGenerator()->create_user());
        $response = $this->process_api_request('GET', "/contexts/{$contextid}/source-selections");

        $this->assert_access_denied_response($response);
    }

    /**
     * An unknown context id in the path results in a not found response.
     */
    public function test_get_source_selection_of_unknown_context(): void {
        $this->resetAfterTest();
        $this->setUser($this->teacher);
        $unknowncontextid = \context_course::instance($this->course->id)->id + 1000;

        $response = $this->process_api_request('GET', "/contexts/{$unknowncontextid}/source-selections");

        $this->assert_not_found_response($response);
    }

    /**
     * Only users who may select sources may list the courses to import sources from.
     */
    public function test_get_importable_courses_requires_selectsources(): void {
        $this->resetAfterTest();
        $contextid = \context_course::instance($this->course->id)->id;
        $othercourse = $this->getDataGenerator()->create_course(['fullname' => 'Other course']);
        $this->getDataGenerator()->enrol_user($this->teacher->id, $othercourse->id, 'editingteacher');

        $this->setUser($this->teacher);
        $response = $this->process_api_request('GET', "/contexts/{$contextid}/source-selections/importable-courses");
        $this->assert_valid_response($response);
        $payload = $this->decode_response($response);
        // The own course is never offered.
        $this->assertSame([(int) $othercourse->id], array_column($payload->items, 'id'));
        $this->assertSame(1, $payload->pagination->totalItems);

        $this->setUser($this->student);
        $response = $this->process_api_request('GET', "/contexts/{$contextid}/source-selections/importable-courses");
        $this->assert_access_denied_response($response);
    }
}
