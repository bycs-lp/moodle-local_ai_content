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

namespace local_ai_content\local\backup;

use local_ai_content\local\model_index;
use local_ai_content\local\source;
use local_ai_content\local\source_citation;
use local_ai_content\local\source_selection_store;

/**
 * Tests for the restore_source_service.
 *
 * @package    local_ai_content
 * @category   test
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[\PHPUnit\Framework\Attributes\CoversClass(restore_source_service::class)]
final class restore_source_service_test extends \advanced_testcase {
    /**
     * Build the backed up data of a source.
     *
     * @param array $fields Fields overriding the defaults.
     * @return \stdClass The data as parsed from the backup.
     */
    private static function source_data(array $fields = []): \stdClass {
        return (object) array_merge([
            'id' => 1000,
            'name' => 'Document',
            'description' => 'Description',
            'content' => 'Content',
            'citation' => source_citation::create('Title', 'https://example.org')->to_json(),
            'enabled' => 1,
            'contentlength' => null,
            'usermodified' => 2,
            'timecreated' => 1000,
            'timemodified' => 1500,
        ], $fields);
    }

    /**
     * A restored document is a new, not indexed document of the course with the backed up fields.
     */
    public function test_restore_document_creates_copy(): void {
        $this->resetAfterTest();
        $this->mock_clock_with_frozen(5000);
        $course = $this->getDataGenerator()->create_course();
        $user = $this->getDataGenerator()->create_user();
        $coursecontext = \context_course::instance($course->id);
        $service = \core\di::get(restore_source_service::class);

        $sourceid = $service->restore_document(
            'restore1',
            $coursecontext->id,
            self::source_data(['enabled' => 0]),
            (int) $user->id,
            false
        );

        $source = source::get_record(['id' => $sourceid]);
        $this->assertSame($coursecontext->id, $source->get_contextid());
        $this->assertSame(source::TYPE_DOCUMENT, $source->get_sourcetype());
        $this->assertSame('Document', $source->get_name());
        $this->assertSame('Description', $source->get_description());
        $this->assertSame('Content', $source->get_content());
        $this->assertSame('https://example.org', $source->get_citation()->get_url());
        $this->assertFalse($source->get_enabled());
        $this->assertNull($source->get_vecstoreid());
        $this->assertSame((int) $user->id, $source->get_usermodified());
        $this->assertSame(1000, $source->get_timecreated());
        $this->assertSame(5000, $source->get_timemodified());
        $this->assertFalse(model_index::is_source_indexed($sourceid));
    }

    /**
     * Restoring into an existing course reuses an identical document of the course at most once, a changed document is
     * copied.
     */
    public function test_restore_document_reuses_identical_documents(): void {
        $this->resetAfterTest();
        $course = $this->getDataGenerator()->create_course();
        $coursecontext = \context_course::instance($course->id);
        /** @var \local_ai_content_generator $generator */
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $existing = $generator->create_source(['contextid' => $coursecontext->id, 'name' => 'Document',
            'content' => 'Content', 'enabled' => false]);
        $existing->set_description('Description');
        $existing->set_citation(source_citation::create('Title', 'https://example.org'));
        $existing->store();
        $service = \core\di::get(restore_source_service::class);

        $first = $service->restore_document('restore1', $coursecontext->id, self::source_data(), 2, true);
        $second = $service->restore_document('restore1', $coursecontext->id, self::source_data(), 2, true);
        $changed = $service->restore_document(
            'restore1',
            $coursecontext->id,
            self::source_data(['content' => 'New']),
            2,
            true
        );
        $notreused = $service->restore_document('restore2', $coursecontext->id, self::source_data(), 2, false);

        $this->assertSame($existing->get_id(), $first);
        $this->assertNotSame($existing->get_id(), $second);
        $this->assertNotSame($existing->get_id(), $changed);
        $this->assertNotSame($existing->get_id(), $notreused);
        // The state of the reused document is kept.
        $this->assertFalse(source::get_record(['id' => $existing->get_id()])->get_enabled());
        $this->assertCount(4, source::get_records_by_contextids([$coursecontext->id]));
    }

    /**
     * A restored module source belongs to the new course module and the course context.
     */
    public function test_restore_module_source(): void {
        $this->resetAfterTest();
        $course = $this->getDataGenerator()->create_course();
        $page = $this->getDataGenerator()->create_module('page', ['course' => $course->id]);
        $coursecontext = \context_course::instance($course->id);
        $service = \core\di::get(restore_source_service::class);

        $sourceid = $service->restore_module_source(
            $coursecontext->id,
            (int) $page->cmid,
            self::source_data(['name' => 'Page', 'content' => null, 'contentlength' => 42]),
            2
        );

        $source = source::get_record(['id' => $sourceid]);
        $this->assertSame(source::TYPE_MODULE, $source->get_sourcetype());
        $this->assertSame((int) $page->cmid, $source->get_cmid());
        $this->assertSame($coursecontext->id, $source->get_contextid());
        $this->assertSame('Page', $source->get_name());
        $this->assertNull($source->get_content());
        $this->assertSame(42, $source->get_contentlength());
        $this->assertTrue($source->get_enabled());
    }

    /**
     * Data provider for test_restore_selection_references.
     *
     * @return array Datasets with the same site flag, the course references flag and the expected kept references.
     */
    public static function restore_selection_references_provider(): array {
        return [
            'same_site' => ['samesite' => true, 'coursereferences' => true, 'expected' => ['global', 'othercourse']],
            'same_site_without_course_references' => ['samesite' => true, 'coursereferences' => false,
                'expected' => ['global']],
            'other_site' => ['samesite' => false, 'coursereferences' => true, 'expected' => []],
        ];
    }

    /**
     * A selection keeps the new ids of the copied sources and references to existing, selectable and accessible sources
     * on the same site, with the backed up modes.
     *
     * @param bool $samesite Whether the backup has been created on this site.
     * @param bool $coursereferences Whether references to sources of courses are kept.
     * @param string[] $expected The keys of the referenced sources kept.
     */
    #[\PHPUnit\Framework\Attributes\DataProvider('restore_selection_references_provider')]
    public function test_restore_selection_references(bool $samesite, bool $coursereferences, array $expected): void {
        $this->resetAfterTest();
        /** @var \local_ai_content_generator $generator */
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $course = $this->getDataGenerator()->create_course();
        $othercourse = $this->getDataGenerator()->create_course();
        $hiddencourse = $this->getDataGenerator()->create_course();
        $teacher = $this->getDataGenerator()->create_and_enrol($course, 'editingteacher');
        $this->getDataGenerator()->enrol_user($teacher->id, $othercourse->id, 'editingteacher');
        $this->setUser($teacher);
        $coursecontext = \context_course::instance($course->id);
        $othercontext = \context_course::instance($othercourse->id);

        $copy = $generator->create_source(['contextid' => $coursecontext->id]);
        $invalidcopy = $generator->create_source(['contextid' => $coursecontext->id]);
        $references = [
            'global' => $generator->create_source(['contextid' => SYSCONTEXTID]),
            'othercourse' => $generator->create_source(['contextid' => $othercontext->id]),
            'notaccessible' => $generator->create_source(['contextid' => \context_course::instance($hiddencourse->id)->id]),
            'notselectable' => $generator->create_source(['contextid' => SYSCONTEXTID, 'enabled' => false]),
        ];
        $modes = [
            100 => source_selection_store::MODE_SEARCH,
            // An invalid mode of a manipulated backup is dropped.
            101 => 'invalid',
            // A source which does not exist (anymore) is dropped.
            999999 => source_selection_store::MODE_FULL,
        ];
        foreach ($references as $reference) {
            $modes[$reference->get_id()] = source_selection_store::MODE_FULL;
        }

        \core\di::get(restore_source_service::class)->restore_selection(
            $coursecontext->id,
            $modes,
            [100 => $copy->get_id(), 101 => $invalidcopy->get_id()],
            $samesite,
            $coursereferences,
            (int) $teacher->id
        );

        $expectedmodes = [$copy->get_id() => source_selection_store::MODE_SEARCH];
        foreach ($expected as $key) {
            $expectedmodes[$references[$key]->get_id()] = source_selection_store::MODE_FULL;
        }
        ksort($expectedmodes);
        $actual = \core\di::get(source_selection_store::class)->get_modes_for_context($coursecontext->id);
        ksort($actual);
        $this->assertSame($expectedmodes, $actual);
    }

    /**
     * A selection is not restored into a context which already has a selection.
     */
    public function test_restore_selection_keeps_existing_selection(): void {
        $this->resetAfterTest();
        $this->setAdminUser();
        /** @var \local_ai_content_generator $generator */
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $course = $this->getDataGenerator()->create_course();
        $coursecontext = \context_course::instance($course->id);
        $existing = $generator->create_source(['contextid' => $coursecontext->id]);
        $copy = $generator->create_source(['contextid' => $coursecontext->id]);
        $store = \core\di::get(source_selection_store::class);
        $store->set_selection_for_context($coursecontext->id, [$existing->get_id() => source_selection_store::MODE_FULL]);

        \core\di::get(restore_source_service::class)->restore_selection(
            $coursecontext->id,
            [100 => source_selection_store::MODE_FULL],
            [100 => $copy->get_id()],
            true,
            true,
            get_admin()->id
        );

        $this->assertSame(
            [$existing->get_id() => source_selection_store::MODE_FULL],
            $store->get_modes_for_context($coursecontext->id)
        );
    }

    /**
     * Data provider for test_resolve_usermodified.
     *
     * @return array Datasets with the mapped user, the same site flag, the state of the original user and the expected user.
     */
    public static function resolve_usermodified_provider(): array {
        return [
            'mapped_user' => ['mapped' => true, 'samesite' => false, 'original' => 'active', 'expected' => 'mapped'],
            'same_site' => ['mapped' => false, 'samesite' => true, 'original' => 'active', 'expected' => 'original'],
            'same_site_deleted_user' => ['mapped' => false, 'samesite' => true, 'original' => 'deleted',
                'expected' => 'restorer'],
            'same_site_missing_user' => ['mapped' => false, 'samesite' => true, 'original' => 'missing',
                'expected' => 'restorer'],
            'other_site' => ['mapped' => false, 'samesite' => false, 'original' => 'active', 'expected' => 'restorer'],
        ];
    }

    /**
     * The user who modified a restored source is the mapped user, otherwise the original user on the same site, otherwise
     * the restoring user.
     *
     * @param bool $mapped Whether the user has been restored with the backup.
     * @param bool $samesite Whether the backup has been created on this site.
     * @param string $original State of the original user: active, deleted or missing.
     * @param string $expected The expected user: mapped, original or restorer.
     */
    #[\PHPUnit\Framework\Attributes\DataProvider('resolve_usermodified_provider')]
    public function test_resolve_usermodified(bool $mapped, bool $samesite, string $original, string $expected): void {
        $this->resetAfterTest();
        $users = [
            'mapped' => (int) $this->getDataGenerator()->create_user()->id,
            'original' => match ($original) {
                'active' => (int) $this->getDataGenerator()->create_user()->id,
                'deleted' => (int) $this->getDataGenerator()->create_user(['deleted' => 1])->id,
                'missing' => 999999,
            },
            'restorer' => (int) $this->getDataGenerator()->create_user()->id,
        ];

        $userid = \core\di::get(restore_source_service::class)->resolve_usermodified(
            $users['original'],
            $mapped ? $users['mapped'] : null,
            $samesite,
            $users['restorer']
        );

        $this->assertSame($users[$expected], $userid);
    }
}
