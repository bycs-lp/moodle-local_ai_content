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
use local_ai_content\tests\route\api_route_testcase;

/**
 * Tests for the routes of the source selection of a context.
 *
 * @package    local_ai_content
 * @category   test
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[\PHPUnit\Framework\Attributes\CoversClass(source_selection::class)]
#[\PHPUnit\Framework\Attributes\CoversClass(importable_courses::class)]
#[\PHPUnit\Framework\Attributes\CoversClass(importable_sources::class)]
#[\PHPUnit\Framework\Attributes\CoversClass(\local_ai_content\route\parameters\path_context::class)]
final class source_selection_test extends api_route_testcase {
    /** @var \stdClass The course. */
    private \stdClass $course;

    /** @var int The id of the course context. */
    private int $contextid;

    /** @var \stdClass Editing teacher of the course. */
    private \stdClass $teacher;

    /** @var \stdClass Student of the course. */
    private \stdClass $student;

    /** @var int Id of a course document source without index. */
    private int $documentid;

    #[\Override]
    protected function setUp(): void {
        parent::setUp();
        $this->resetAfterTest();
        $this->add_class_routes_to_route_loader(source_selection::class);
        $this->add_class_routes_to_route_loader(importable_courses::class);
        $this->add_class_routes_to_route_loader(importable_sources::class);

        $generator = $this->getDataGenerator();
        $this->course = $generator->create_course();
        $this->contextid = \core\context\course::instance($this->course->id)->id;
        $this->teacher = $generator->create_and_enrol($this->course, 'editingteacher');
        $this->student = $generator->create_and_enrol($this->course, 'student');
        /** @var \local_ai_content_generator $aicontentgenerator */
        $aicontentgenerator = $generator->get_plugin_generator('local_ai_content');
        $this->documentid = $aicontentgenerator->create_source([
            'contextid' => $this->contextid,
            'content' => 'Content of the course document.',
        ])->get_id();
    }

    /**
     * Send a PUT request replacing the selected sources of the course.
     *
     * @param array $selectedsources The selected sources as list of ['id' => …, 'mode' => …], may be invalid to test the
     *  validation.
     * @return \Psr\Http\Message\ResponseInterface The response.
     */
    private function put_selection(array $selectedsources): \Psr\Http\Message\ResponseInterface {
        return $this->process_api_request(
            'PUT',
            "/contexts/{$this->contextid}/source-selection",
            body: Utils::streamFor(json_encode(['selectedSources' => $selectedsources])),
        );
    }

    /**
     * A teacher saves a selection, a student reads it but may not change it.
     */
    public function test_save_and_get_source_selection(): void {
        $expected = [(object) ['id' => $this->documentid, 'mode' => 'full']];

        $this->setUser($this->teacher);
        // The document has no index, so it can only be selected with its complete content: the search mode is dropped.
        $response = $this->put_selection([['id' => $this->documentid, 'mode' => 'search']]);
        $this->assert_valid_response($response);
        $this->assertSame([], $this->decode_response($response)->selectedSources);

        $response = $this->put_selection([['id' => $this->documentid, 'mode' => 'full']]);
        $this->assert_valid_response($response);
        // The response is the same representation as the one of GET.
        $payload = $this->decode_response($response);
        $this->assertEquals($expected, $payload->selectedSources);
        $this->assertSame([$this->documentid], array_column($payload->courseDocuments, 'id'));

        $this->setUser($this->student);
        $response = $this->process_api_request('GET', "/contexts/{$this->contextid}/source-selection");
        $this->assert_valid_response($response);
        $payload = $this->decode_response($response);
        $this->assertFalse($payload->canSelect);
        $this->assertEquals($expected, $payload->selectedSources);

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
        $this->setUser($this->teacher);

        $response = $this->put_selection([$entry]);

        $this->assert_valid_response($response, $status);
        if ($field !== null) {
            $this->assertSame($field, $this->decode_response($response)->details[0]->field);
        }
    }

    /**
     * Users who are not enrolled in the course get no access to its selection.
     */
    public function test_get_source_selection_without_course_access(): void {
        $this->setUser($this->getDataGenerator()->create_user());
        $response = $this->process_api_request('GET', "/contexts/{$this->contextid}/source-selection");

        $this->assert_access_denied_response($response);
    }

    /**
     * An unknown context id in the path results in a not found response.
     */
    public function test_get_source_selection_of_unknown_context(): void {
        $this->setUser($this->teacher);
        $unknowncontextid = $this->contextid + 1000;

        $response = $this->process_api_request('GET', "/contexts/{$unknowncontextid}/source-selection");

        $this->assert_not_found_response($response);
    }

    /**
     * Only users who may select sources may list the courses to import sources from; the courses are sorted.
     */
    public function test_get_importable_courses(): void {
        $courses = [];
        foreach (['Course A', 'Course B'] as $fullname) {
            $courses[] = $this->getDataGenerator()->create_course(['fullname' => $fullname]);
            $this->getDataGenerator()->enrol_user($this->teacher->id, end($courses)->id, 'editingteacher');
        }

        $this->setUser($this->teacher);
        $response = $this->process_api_request('GET', "/contexts/{$this->contextid}/importable-courses?sort=-fullname");
        $this->assert_valid_response($response);
        $payload = $this->decode_response($response);
        // The own course is never offered.
        $this->assertSame([(int) $courses[1]->id, (int) $courses[0]->id], array_column($payload->items, 'id'));
        $this->assertSame(2, $payload->pagination->totalItems);

        $response = $this->process_api_request('GET', "/contexts/{$this->contextid}/importable-courses?sort=summary");
        $this->assert_valid_response($response, 422);

        $this->setUser($this->student);
        $response = $this->process_api_request('GET', "/contexts/{$this->contextid}/importable-courses");
        $this->assert_access_denied_response($response);
    }

    /**
     * The sources of another course are returned as paginated collection.
     */
    public function test_get_importable_sources(): void {
        $othercourse = $this->getDataGenerator()->create_course();
        $this->getDataGenerator()->enrol_user($this->teacher->id, $othercourse->id, 'editingteacher');
        /** @var \local_ai_content_generator $aicontentgenerator */
        $aicontentgenerator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $othercontextid = \core\context\course::instance($othercourse->id)->id;
        $documentids = [
            $aicontentgenerator->create_source(['contextid' => $othercontextid, 'name' => 'B', 'content' => 'B'])->get_id(),
            $aicontentgenerator->create_source(['contextid' => $othercontextid, 'name' => 'A', 'content' => 'A'])->get_id(),
        ];

        $this->setUser($this->teacher);
        $response = $this->process_api_request(
            'GET',
            "/contexts/{$this->contextid}/importable-sources?sourcecourseid={$othercourse->id}&pagesize=1&sort=-name",
        );

        $this->assert_valid_response($response);
        $payload = $this->decode_response($response);
        $this->assertSame([$documentids[0]], array_column($payload->items, 'id'));
        $this->assertSame(2, $payload->pagination->totalItems);
    }

    /**
     * Users who may select sources preview every usable document, students only the documents selected for the context.
     */
    public function test_get_selectable_document(): void {
        $path = "/contexts/{$this->contextid}/selectable-documents/{$this->documentid}";

        $this->setUser($this->teacher);
        $response = $this->process_api_request('GET', $path);
        $this->assert_valid_response($response);
        $payload = $this->decode_response($response);
        $this->assertSame($this->documentid, $payload->id);
        $this->assertSame('Content of the course document.', $payload->content);
        $this->assertNull($payload->fileUrl);

        $this->setUser($this->student);
        $this->assert_access_denied_response($this->process_api_request('GET', $path));

        $this->setUser($this->teacher);
        $this->assert_valid_response($this->put_selection([['id' => $this->documentid, 'mode' => 'full']]));

        $this->setUser($this->student);
        $this->assert_valid_response($this->process_api_request('GET', $path));
    }

    /**
     * Unknown sources and sources the user may not use are not found.
     */
    public function test_get_selectable_document_not_found(): void {
        /** @var \local_ai_content_generator $aicontentgenerator */
        $aicontentgenerator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $disabledid = $aicontentgenerator->create_source(['contextid' => $this->contextid, 'enabled' => false])->get_id();
        $this->setUser($this->teacher);

        foreach ([$this->documentid + 1000, $disabledid] as $sourceid) {
            $response = $this->process_api_request('GET', "/contexts/{$this->contextid}/selectable-documents/{$sourceid}");
            $this->assert_not_found_response($response);
        }
    }
}
