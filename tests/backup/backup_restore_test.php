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

namespace local_ai_content\backup;

use backup;
use backup_controller;
use backup_setting;
use local_ai_content\local\backup\restore_source_service;
use local_ai_content\local\document_file_service;
use local_ai_content\local\model_index;
use local_ai_content\local\source;
use local_ai_content\local\source_selection_store;
use restore_controller;
use restore_dbops;

defined('MOODLE_INTERNAL') || die();

global $CFG;
require_once($CFG->dirroot . '/backup/util/includes/backup_includes.php');
require_once($CFG->dirroot . '/backup/util/includes/restore_includes.php');
require_once($CFG->dirroot . '/local/ai_content/backup/moodle2/backup_local_ai_content_plugin.class.php');
require_once($CFG->dirroot . '/local/ai_content/backup/moodle2/restore_local_ai_content_plugin.class.php');

/**
 * Tests for the backup and restore of sources and source selections.
 *
 * @package    local_ai_content
 * @category   test
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[\PHPUnit\Framework\Attributes\CoversClass(\backup_local_ai_content_plugin::class)]
#[\PHPUnit\Framework\Attributes\CoversClass(\restore_local_ai_content_plugin::class)]
#[\PHPUnit\Framework\Attributes\CoversMethod(\local_ai_content\local\hook_callbacks::class, 'after_restore_root_define_settings')]
final class backup_restore_test extends \advanced_testcase {
    /** @var string Selection mode full. */
    private const FULL = source_selection_store::MODE_FULL;

    /** @var string Selection mode search. */
    private const SEARCH = source_selection_store::MODE_SEARCH;

    /**
     * Create a course with a course document, a page shared with AI, blocks in the course and the page and selections.
     *
     * @return array{course: \stdClass, page: \stdClass, document: source, modulesource: source, globaldocument: source,
     *     courseblock: \stdClass, moduleblock: \stdClass} The course, its page and sources, the global document and the
     *     blocks.
     */
    private function create_course_with_sources(): array {
        /** @var \local_ai_content_generator $generator */
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $course = $this->getDataGenerator()->create_course();
        $coursecontext = \context_course::instance($course->id);
        $page = $this->getDataGenerator()->create_module('page', ['course' => $course->id, 'name' => 'Page']);
        $modulecontext = \context_module::instance($page->cmid);

        $document = $generator->create_source(['contextid' => $coursecontext->id, 'name' => 'Document', 'content' => 'Text',
            'vecstoreid' => 42]);
        $generator->create_model_index(['sourceid' => $document->get_id()]);
        $modulesource = $generator->create_source(['contextid' => $coursecontext->id, 'sourcetype' => source::TYPE_MODULE,
            'cmid' => $page->cmid, 'name' => 'Page', 'vecstoreid' => 42]);
        $generator->create_model_index(['sourceid' => $modulesource->get_id()]);
        $globaldocument = $generator->create_source(['contextid' => SYSCONTEXTID, 'name' => 'Global']);

        // Blocks are backed up with their configuration, which must not be empty.
        $configdata = base64_encode(serialize((object) []));
        $courseblock = $this->getDataGenerator()->create_block('html', ['parentcontextid' => $coursecontext->id,
            'pagetypepattern' => 'course-view-*', 'configdata' => $configdata]);
        $moduleblock = $this->getDataGenerator()->create_block('html', ['parentcontextid' => $modulecontext->id,
            'pagetypepattern' => 'mod-page-*', 'configdata' => $configdata]);

        $store = \core\di::get(source_selection_store::class);
        $store->set_selection_for_context($coursecontext->id, [
            $document->get_id() => self::FULL,
            $modulesource->get_id() => self::SEARCH,
            $globaldocument->get_id() => self::FULL,
        ]);
        $store->set_selection_for_context(\context_block::instance($courseblock->id)->id, [
            $modulesource->get_id() => self::FULL,
        ]);
        $store->set_selection_for_context($modulecontext->id, [$document->get_id() => self::SEARCH]);
        $store->set_selection_for_context(\context_block::instance($moduleblock->id)->id, [
            $modulesource->get_id() => self::SEARCH,
            $globaldocument->get_id() => self::FULL,
        ]);

        return [
            'course' => $course,
            'page' => $page,
            'document' => $document,
            'modulesource' => $modulesource,
            'globaldocument' => $globaldocument,
            'courseblock' => $courseblock,
            'moduleblock' => $moduleblock,
        ];
    }

    /**
     * Back up a course without users.
     *
     * @param int $courseid The course id.
     * @param ?callable $configure Function receiving the backup plan to change settings.
     * @return string The backup id, the backup is kept unzipped in the temp directory.
     */
    private function backup_course(int $courseid, ?callable $configure = null): string {
        global $CFG, $USER;

        // Turn off file logging, otherwise the backup directory cannot be deleted.
        $CFG->backup_file_logger_level = backup::LOG_NONE;
        // MODE_IMPORT keeps the backup unzipped in the temp directory.
        $bc = new backup_controller(
            backup::TYPE_1COURSE,
            $courseid,
            backup::FORMAT_MOODLE,
            backup::INTERACTIVE_NO,
            backup::MODE_IMPORT,
            $USER->id
        );
        $bc->get_plan()->get_setting('users')->set_status(backup_setting::NOT_LOCKED);
        $bc->get_plan()->get_setting('users')->set_value(false);
        if ($configure !== null) {
            $configure($bc->get_plan());
        }
        $backupid = $bc->get_backupid();
        $bc->execute_plan();
        $bc->destroy();
        return $backupid;
    }

    /**
     * Restore a backup.
     *
     * @param string $backupid The backup id.
     * @param int $target One of the backup::TARGET_* constants.
     * @param ?int $courseid The id of an existing target course, null to create a new course.
     * @param array $settings Restore settings to set, indexed by name.
     * @return int The id of the target course.
     */
    private function restore_backup(
        string $backupid,
        int $target = backup::TARGET_NEW_COURSE,
        ?int $courseid = null,
        array $settings = []
    ): int {
        global $USER;

        if ($courseid === null) {
            $courseid = restore_dbops::create_new_course('Restored', 'restored' . random_string(5), 1);
        }
        $rc = new restore_controller($backupid, $courseid, backup::INTERACTIVE_NO, backup::MODE_GENERAL, $USER->id, $target);
        foreach ($settings as $name => $value) {
            $rc->get_plan()->get_setting($name)->set_value($value);
        }
        $this->assertTrue($rc->execute_precheck());
        $rc->execute_plan();
        $rc->destroy();
        return $courseid;
    }

    /**
     * Pretend that a backup has been created on another site.
     *
     * @param string $backupid The backup id.
     */
    private function make_backup_foreign(string $backupid): void {
        $file = make_backup_temp_directory($backupid) . '/moodle_backup.xml';
        $xml = file_get_contents($file);
        $xml = preg_replace(
            '~<original_site_identifier_hash>[^<]*</original_site_identifier_hash>~',
            '<original_site_identifier_hash>' . md5('othersite') . '</original_site_identifier_hash>',
            $xml
        );
        file_put_contents($file, $xml);
    }

    /**
     * Return the restored sources of a course by name.
     *
     * @param int $courseid The course id.
     * @return array<string, source> The sources of the course context indexed by name, sorted by name.
     */
    private function get_sources_by_name(int $courseid): array {
        $sources = [];
        foreach (source::get_records_by_contextids([\context_course::instance($courseid)->id]) as $source) {
            $this->assertArrayNotHasKey($source->get_name(), $sources);
            $sources[$source->get_name()] = $source;
        }
        ksort($sources);
        return $sources;
    }

    /**
     * Return the selection modes of a context.
     *
     * @param int $contextid The context id.
     * @return array<int, string> The modes indexed by source id, sorted by source id.
     */
    private function get_modes(int $contextid): array {
        $modes = \core\di::get(source_selection_store::class)->get_modes_for_context($contextid);
        ksort($modes);
        return $modes;
    }

    /**
     * Sort selection modes by source id.
     *
     * @param array<int, string> $modes The modes indexed by source id.
     * @return array<int, string> The sorted modes.
     */
    private static function sorted(array $modes): array {
        ksort($modes);
        return $modes;
    }

    /**
     * Return the only course module of a course.
     *
     * @param int $courseid The course id.
     * @return \cm_info The course module.
     */
    private function get_only_cm(int $courseid): \cm_info {
        $cms = get_fast_modinfo($courseid)->get_cms();
        $this->assertCount(1, $cms);
        return reset($cms);
    }

    /**
     * Return the only block of a context.
     *
     * @param int $parentcontextid The context the block is placed in.
     * @return \context_block The context of the block.
     */
    private function get_only_block_context(int $parentcontextid): \context_block {
        global $DB;

        $blocks = $DB->get_records('block_instances', ['parentcontextid' => $parentcontextid, 'blockname' => 'html']);
        $this->assertCount(1, $blocks);
        return \context_block::instance(reset($blocks)->id);
    }

    /**
     * Restoring into a new course copies the course documents and module sources (not indexed) and restores the selections
     * with the new ids of the copies and the references to global sources.
     */
    public function test_restore_into_new_course(): void {
        $this->resetAfterTest();
        $this->setAdminUser();
        $data = $this->create_course_with_sources();

        $newcourseid = $this->restore_backup($this->backup_course($data['course']->id));

        $sources = $this->get_sources_by_name($newcourseid);
        $this->assertSame(['Document', 'Page'], array_keys($sources));
        $document = $sources['Document'];
        $modulesource = $sources['Page'];
        $cm = $this->get_only_cm($newcourseid);
        $this->assertSame(source::TYPE_DOCUMENT, $document->get_sourcetype());
        $this->assertSame('Text', $document->get_content());
        $this->assertSame(source::TYPE_MODULE, $modulesource->get_sourcetype());
        $this->assertSame((int) $cm->id, $modulesource->get_cmid());
        $this->assertTrue($modulesource->get_enabled());
        foreach ($sources as $source) {
            $this->assertNull($source->get_vecstoreid());
            $this->assertFalse(model_index::is_source_indexed($source->get_id()));
        }
        // The original sources are unchanged.
        $this->assertTrue(model_index::is_source_indexed($data['document']->get_id()));

        $globalid = $data['globaldocument']->get_id();
        $coursecontext = \context_course::instance($newcourseid);
        $this->assertSame(self::sorted([
            $document->get_id() => self::FULL,
            $modulesource->get_id() => self::SEARCH,
            $globalid => self::FULL,
        ]), $this->get_modes($coursecontext->id));
        $this->assertSame(
            [$modulesource->get_id() => self::FULL],
            $this->get_modes($this->get_only_block_context($coursecontext->id)->id)
        );
        $this->assertSame([$document->get_id() => self::SEARCH], $this->get_modes($cm->context->id));
        $this->assertSame(
            self::sorted([$modulesource->get_id() => self::SEARCH, $globalid => self::FULL]),
            $this->get_modes($this->get_only_block_context($cm->context->id)->id)
        );
    }

    /**
     * Restoring a backup of another site keeps only the copies of the sources of the backup, ids of references are not
     * looked up.
     */
    public function test_restore_from_other_site_drops_references(): void {
        $this->resetAfterTest();
        $this->setAdminUser();
        $data = $this->create_course_with_sources();
        $backupid = $this->backup_course($data['course']->id);
        $this->make_backup_foreign($backupid);

        $newcourseid = $this->restore_backup($backupid);

        $sources = $this->get_sources_by_name($newcourseid);
        $cm = $this->get_only_cm($newcourseid);
        $this->assertSame(self::sorted([
            $sources['Document']->get_id() => self::FULL,
            $sources['Page']->get_id() => self::SEARCH,
        ]), $this->get_modes(\context_course::instance($newcourseid)->id));
        $this->assertSame(
            [$sources['Page']->get_id() => self::SEARCH],
            $this->get_modes($this->get_only_block_context($cm->context->id)->id)
        );
        // The user of the other site is replaced by the restoring user.
        $this->assertSame((int) get_admin()->id, $sources['Document']->get_usermodified());
    }

    /**
     * Restoring on the same site without users keeps the original user as the user who modified the sources.
     */
    public function test_restore_keeps_original_user_on_same_site(): void {
        $this->resetAfterTest();
        $teacher = $this->getDataGenerator()->create_user();
        $this->setUser($teacher);
        /** @var \local_ai_content_generator $generator */
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $course = $this->getDataGenerator()->create_course();
        $generator->create_source(['contextid' => \context_course::instance($course->id)->id, 'name' => 'Document']);
        $this->setAdminUser();

        $newcourseid = $this->restore_backup($this->backup_course($course->id));

        $this->assertSame((int) $teacher->id, $this->get_sources_by_name($newcourseid)['Document']->get_usermodified());
    }

    /**
     * The file of a document created from a file is backed up and restored into the restored document.
     */
    public function test_restore_document_file(): void {
        $this->resetAfterTest();
        $this->setAdminUser();
        /** @var \local_ai_content_generator $generator */
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $course = $this->getDataGenerator()->create_course();
        $document = $generator->create_source(['contextid' => \context_course::instance($course->id)->id, 'name' => 'Document']);
        $fileservice = \core\di::get(document_file_service::class);
        $fileservice->save_draft_file($document, $generator->create_draft_file('notes.txt', 'Text of the file'));

        $newcourseid = $this->restore_backup($this->backup_course($course->id));

        $restored = $this->get_sources_by_name($newcourseid)['Document'];
        $this->assertNotSame($document->get_id(), $restored->get_id());
        $file = $fileservice->get_file($restored);
        $this->assertSame('notes.txt', $file->get_filename());
        $this->assertSame('Text of the file', $file->get_content());
    }

    /**
     * Importing twice with "overwrite course configuration" reuses identical documents, copies changed documents and the
     * activities with their sources, and keeps the existing selections.
     */
    public function test_import_with_overwrite_conf_reuses_documents(): void {
        $this->resetAfterTest();
        $this->setAdminUser();
        $data = $this->create_course_with_sources();
        $target = $this->getDataGenerator()->create_course();
        $targetcontext = \context_course::instance($target->id);

        $this->restore_backup(
            $this->backup_course($data['course']->id),
            backup::TARGET_EXISTING_ADDING,
            (int) $target->id,
            ['overwrite_conf' => true]
        );
        $firstdocument = $this->get_sources_by_name($target->id)['Document'];
        $firstselection = $this->get_modes($targetcontext->id);
        $firstblockcontext = $this->get_only_block_context($targetcontext->id);
        $firstblockselection = $this->get_modes($firstblockcontext->id);
        $this->assertNotEmpty($firstblockselection);

        $this->restore_backup(
            $this->backup_course($data['course']->id),
            backup::TARGET_EXISTING_ADDING,
            (int) $target->id,
            ['overwrite_conf' => true]
        );

        $sources = source::get_records_by_contextids([$targetcontext->id]);
        $documents = array_filter($sources, static fn(source $s): bool => $s->get_sourcetype() === source::TYPE_DOCUMENT);
        $modulesources = array_filter($sources, static fn(source $s): bool => $s->get_sourcetype() === source::TYPE_MODULE);
        $this->assertSame([$firstdocument->get_id()], array_values(array_map(
            static fn(source $s): int => $s->get_id(),
            $documents
        )));
        $this->assertCount(2, $modulesources);
        $this->assertSame($firstselection, $this->get_modes($targetcontext->id));
        // The block has been reused by core, its selection is kept.
        $this->assertSame($firstblockcontext->id, $this->get_only_block_context($targetcontext->id)->id);
        $this->assertSame($firstblockselection, $this->get_modes($firstblockcontext->id));

        // A document edited in the target course is copied again.
        $firstdocument->set_content('Edited');
        $firstdocument->store();
        $this->restore_backup(
            $this->backup_course($data['course']->id),
            backup::TARGET_EXISTING_ADDING,
            (int) $target->id,
            ['overwrite_conf' => true]
        );
        $documents = array_filter(
            source::get_records_by_contextids([$targetcontext->id]),
            static fn(source $s): bool => $s->get_sourcetype() === source::TYPE_DOCUMENT
        );
        $this->assertCount(2, $documents);
    }

    /**
     * Importing without "overwrite course configuration" restores no course documents, the selections of the activities
     * reference the documents of the source course.
     */
    public function test_import_without_overwrite_conf_references_source_course_documents(): void {
        $this->resetAfterTest();
        $this->setAdminUser();
        $data = $this->create_course_with_sources();
        $target = $this->getDataGenerator()->create_course();
        $targetcontext = \context_course::instance($target->id);

        $this->restore_backup($this->backup_course($data['course']->id), backup::TARGET_EXISTING_ADDING, (int) $target->id);

        $sources = $this->get_sources_by_name($target->id);
        $this->assertSame(['Page'], array_keys($sources));
        $this->assertSame([], $this->get_modes($targetcontext->id));
        $cm = $this->get_only_cm($target->id);
        $this->assertSame([$data['document']->get_id() => self::SEARCH], $this->get_modes($cm->context->id));
    }

    /**
     * Restoring into an existing course deleting its contents first replaces its sources and selection.
     */
    public function test_restore_deleting_existing_contents(): void {
        $this->resetAfterTest();
        $this->setAdminUser();
        $data = $this->create_course_with_sources();
        $coursecontext = \context_course::instance($data['course']->id);
        $backupid = $this->backup_course($data['course']->id);

        $this->restore_backup(
            $backupid,
            backup::TARGET_EXISTING_DELETING,
            (int) $data['course']->id,
            ['overwrite_conf' => true]
        );

        $sources = $this->get_sources_by_name($data['course']->id);
        $this->assertSame(['Document', 'Page'], array_keys($sources));
        $this->assertNull(source::get_record(['id' => $data['document']->get_id()]));
        $this->assertSame(self::sorted([
            $sources['Document']->get_id() => self::FULL,
            $sources['Page']->get_id() => self::SEARCH,
            $data['globaldocument']->get_id() => self::FULL,
        ]), $this->get_modes($coursecontext->id));
    }

    /**
     * Duplicating an activity copies its source and restores the selections of the module context and its blocks,
     * referencing the documents of the course.
     */
    public function test_duplicate_activity(): void {
        $this->resetAfterTest();
        $this->setAdminUser();
        $data = $this->create_course_with_sources();
        $course = get_course($data['course']->id);

        $newcm = (new \core_courseformat\local\cmactions($course))->duplicate($data['page']->cmid);

        $copy = source::get_record(['cmid' => $newcm->id, 'sourcetype' => source::TYPE_MODULE]);
        $this->assertNotNull($copy);
        $this->assertNotSame($data['modulesource']->get_id(), $copy->get_id());
        $this->assertSame(\context_course::instance($course->id)->id, $copy->get_contextid());
        $this->assertFalse(model_index::is_source_indexed($copy->get_id()));
        $this->assertSame([$data['document']->get_id() => self::SEARCH], $this->get_modes($newcm->context->id));
        $this->assertSame(
            self::sorted([$copy->get_id() => self::SEARCH, $data['globaldocument']->get_id() => self::FULL]),
            $this->get_modes($this->get_only_block_context($newcm->context->id)->id)
        );
    }

    /**
     * A selection of an activity not included in the backup references the activity of the original course.
     */
    public function test_partial_backup_references_excluded_activity(): void {
        $this->resetAfterTest();
        $this->setAdminUser();
        $data = $this->create_course_with_sources();
        $cmid = $data['page']->cmid;

        $newcourseid = $this->restore_backup($this->backup_course(
            $data['course']->id,
            static fn(\backup_plan $plan) => $plan->get_setting('page_' . $cmid . '_included')->set_value(false)
        ));

        $sources = $this->get_sources_by_name($newcourseid);
        $this->assertSame(['Document'], array_keys($sources));
        $this->assertSame(
            [$data['modulesource']->get_id() => self::FULL],
            $this->get_modes($this->get_only_block_context(\context_course::instance($newcourseid)->id)->id)
        );
    }

    /**
     * Restoring an activity from the recycle bin restores its source (shared, not indexed) and its selections.
     */
    public function test_restore_activity_from_recycle_bin(): void {
        global $DB;

        $this->resetAfterTest();
        $this->setAdminUser();
        set_config('coursebinenable', 1, 'tool_recyclebin');
        $data = $this->create_course_with_sources();
        $courseid = (int) $data['course']->id;

        (new \core_courseformat\local\cmactions(get_course($courseid)))->delete($data['page']->cmid);
        $this->assertNull(source::get_record(['id' => $data['modulesource']->get_id()]));
        $recyclebin = new \tool_recyclebin\course_bin($courseid);
        $items = $recyclebin->get_items();
        $this->assertCount(1, $items);
        $recyclebin->restore_item(reset($items));

        $cm = $this->get_only_cm($courseid);
        $restored = source::get_record(['cmid' => $cm->id, 'sourcetype' => source::TYPE_MODULE]);
        $this->assertTrue($restored->get_enabled());
        $this->assertFalse(model_index::is_source_indexed($restored->get_id()));
        $this->assertSame([$data['document']->get_id() => self::SEARCH], $this->get_modes($cm->context->id));
        $this->assertSame(
            self::sorted([$restored->get_id() => self::SEARCH, $data['globaldocument']->get_id() => self::FULL]),
            $this->get_modes($this->get_only_block_context($cm->context->id)->id)
        );
        $this->assertFalse($DB->record_exists('local_ai_content_selection', ['sourceid' => $data['modulesource']->get_id()]));
    }

    /**
     * Without the capability to manage sources in the target course neither sources nor selections are restored.
     */
    public function test_restore_requires_managesources(): void {
        global $DB;

        $this->resetAfterTest();
        $this->setAdminUser();
        $data = $this->create_course_with_sources();
        $backupid = $this->backup_course($data['course']->id);
        $target = $this->getDataGenerator()->create_course();
        $teacher = $this->getDataGenerator()->create_and_enrol($target, 'editingteacher');
        $this->getDataGenerator()->enrol_user($teacher->id, $data['course']->id, 'editingteacher');
        $roleid = $DB->get_field('role', 'id', ['shortname' => 'editingteacher']);
        assign_capability('local/ai_content:managesources', CAP_PROHIBIT, $roleid, \context_course::instance($target->id));
        $this->setUser($teacher);

        $this->restore_backup($backupid, backup::TARGET_EXISTING_ADDING, (int) $target->id);

        $this->assertSame([], source::get_records_by_contextids([\context_course::instance($target->id)->id]));
        $this->assertSame([], $this->get_modes($this->get_only_cm($target->id)->context->id));
    }

    /**
     * The restore settings are defined with sources included and course references kept, the latter is hidden. Restoring
     * into an existing course without the capability to manage sources locks the sources off.
     */
    public function test_restore_settings(): void {
        global $DB, $USER;

        $this->resetAfterTest();
        $this->setAdminUser();
        $data = $this->create_course_with_sources();
        $backupid = $this->backup_course($data['course']->id);
        $target = $this->getDataGenerator()->create_course();

        $rc = new restore_controller(
            $backupid,
            $target->id,
            backup::INTERACTIVE_NO,
            backup::MODE_GENERAL,
            $USER->id,
            backup::TARGET_EXISTING_ADDING
        );
        $sources = $rc->get_plan()->get_setting(restore_source_service::SETTING_SOURCES);
        $coursereferences = $rc->get_plan()->get_setting(restore_source_service::SETTING_COURSEREFERENCES);
        // Boolean settings store their value as integer.
        $this->assertSame(1, $sources->get_value());
        $this->assertSame(\base_setting::NOT_LOCKED, $sources->get_status());
        $this->assertSame(\base_setting::VISIBLE, $sources->get_visibility());
        $this->assertSame(1, $coursereferences->get_value());
        $this->assertSame(\base_setting::HIDDEN, $coursereferences->get_visibility());
        $rc->destroy();

        $teacher = $this->getDataGenerator()->create_and_enrol($target, 'editingteacher');
        $roleid = $DB->get_field('role', 'id', ['shortname' => 'editingteacher']);
        assign_capability('local/ai_content:managesources', CAP_PROHIBIT, $roleid, \context_course::instance($target->id));
        $rc = new restore_controller(
            $backupid,
            $target->id,
            backup::INTERACTIVE_NO,
            backup::MODE_GENERAL,
            $teacher->id,
            backup::TARGET_EXISTING_ADDING
        );
        $sources = $rc->get_plan()->get_setting(restore_source_service::SETTING_SOURCES);
        $this->assertSame(0, $sources->get_value());
        $this->assertSame(\base_setting::LOCKED_BY_PERMISSION, $sources->get_status());
        $rc->destroy();
    }

    /**
     * With the setting switched off neither sources nor selections are restored.
     */
    public function test_restore_setting_off(): void {
        global $DB;

        $this->resetAfterTest();
        $this->setAdminUser();
        $data = $this->create_course_with_sources();

        $newcourseid = $this->restore_backup($this->backup_course($data['course']->id), settings: [
            restore_source_service::SETTING_SOURCES => false,
        ]);

        $this->assertSame([], $this->get_sources_by_name($newcourseid));
        [$insql, $params] = $DB->get_in_or_equal(array_keys(\context_course::instance($newcourseid)->get_child_contexts()));
        $this->assertFalse($DB->record_exists_select('local_ai_content_selection', "contextid {$insql}", $params));
        $this->assertSame([], $this->get_modes(\context_course::instance($newcourseid)->id));
    }

    /**
     * Without course references only references to global sources are kept.
     */
    public function test_restore_without_course_references(): void {
        $this->resetAfterTest();
        $this->setAdminUser();
        $data = $this->create_course_with_sources();
        $cmid = $data['page']->cmid;
        $backupid = $this->backup_course(
            $data['course']->id,
            static fn(\backup_plan $plan) => $plan->get_setting('page_' . $cmid . '_included')->set_value(false)
        );

        $newcourseid = $this->restore_backup($backupid, settings: [restore_source_service::SETTING_COURSEREFERENCES => false]);

        $coursecontext = \context_course::instance($newcourseid);
        $document = $this->get_sources_by_name($newcourseid)['Document'];
        // The reference to the activity of the original course is dropped.
        $this->assertSame(self::sorted([
            $document->get_id() => self::FULL,
            $data['globaldocument']->get_id() => self::FULL,
        ]), $this->get_modes($coursecontext->id));
        $this->assertSame([], $this->get_modes($this->get_only_block_context($coursecontext->id)->id));
    }
}
