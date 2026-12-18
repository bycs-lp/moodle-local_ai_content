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

namespace local_ai_content\local;

use local_ai_content\task\check_source_changes_adhoc;
use local_ai_content\task\delete_vectors_adhoc;

/**
 * Tests for the event observers of local_ai_content.
 *
 * @package    local_ai_content
 * @category   test
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[\PHPUnit\Framework\Attributes\CoversClass(observer::class)]
#[\PHPUnit\Framework\Attributes\CoversClass(\local_ai_content\cm_content_extractor::class)]
final class observer_test extends \advanced_testcase {
    /**
     * The content change events of all extractors are registered once each.
     */
    public function test_get_content_change_observers(): void {
        $observers = observer::get_content_change_observers();

        $eventnames = array_column($observers, 'eventname');
        $this->assertSame(array_unique($eventnames), $eventnames);
        foreach (
            [
            \core\event\course_module_updated::class,
            \mod_book\event\chapter_updated::class,
            \mod_lesson\event\page_moved::class,
            \mod_folder\event\folder_updated::class,
            ] as $eventclass
        ) {
            $this->assertContains('\\' . $eventclass, $eventnames);
        }
        $this->assertSame(
            ['\\' . observer::class . '::module_content_changed'],
            array_values(array_unique(array_column($observers, 'callback')))
        );
    }

    /**
     * Updating a book chapter queues the content change check of the indexed source of the book as the user who
     * updated the chapter.
     */
    public function test_book_chapter_update_queues_change_check(): void {
        global $DB;

        $this->resetAfterTest();
        $course = $this->getDataGenerator()->create_course();
        $teacher = $this->getDataGenerator()->create_and_enrol($course, 'editingteacher');
        $this->setUser($teacher);
        $book = $this->getDataGenerator()->create_module('book', ['course' => $course->id]);
        /** @var \mod_book_generator $bookgenerator */
        $bookgenerator = $this->getDataGenerator()->get_plugin_generator('mod_book');
        $chapter = $bookgenerator->create_chapter(['bookid' => $book->id, 'content' => 'Chapter content']);
        $context = \context_module::instance($book->cmid);
        /** @var \local_ai_content_generator $generator */
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $source = $generator->create_source([
            'contextid' => $context->id,
            'sourcetype' => source::TYPE_MODULE,
            'cmid' => $book->cmid,
        ]);
        $generator->create_model_index(['sourceid' => $source->get_id()]);

        \mod_book\event\chapter_updated::create_from_chapter($book, $context, $chapter)->trigger();

        $tasks = $DB->get_records('task_adhoc', ['classname' => '\\' . check_source_changes_adhoc::class]);
        $this->assertCount(1, $tasks);
        $task = reset($tasks);
        $this->assertSame($source->get_id(), (int) json_decode($task->customdata)->sourceid);
        $this->assertSame((int) $teacher->id, (int) $task->userid);
    }

    /**
     * Removing the contents of a course deletes its document and module sources (queueing the deletion of their vectors)
     * and the selection of the course context, but keeps external sources of the course and sources of other courses.
     */
    public function test_course_content_deleted_deletes_course_sources(): void {
        global $DB;

        $this->resetAfterTest();
        /** @var \local_ai_content_generator $generator */
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $course = $this->getDataGenerator()->create_course();
        $othercourse = $this->getDataGenerator()->create_course();
        $coursecontext = \context_course::instance($course->id);
        $othercoursecontext = \context_course::instance($othercourse->id);
        $page = $this->getDataGenerator()->create_module('page', ['course' => $course->id]);

        $document = $generator->create_source(['contextid' => $coursecontext->id, 'vecstoreid' => 42]);
        $modulesource = $generator->create_source([
            'contextid' => $coursecontext->id,
            'sourcetype' => source::TYPE_MODULE,
            'cmid' => $page->cmid,
        ]);
        $external = $generator->create_source([
            'contextid' => $coursecontext->id,
            'sourcetype' => source::TYPE_EXTERNAL,
            'vecstoreid' => 42,
        ]);
        $otherdocument = $generator->create_source(['contextid' => $othercoursecontext->id]);
        $globaldocument = $generator->create_source(['contextid' => \context_system::instance()->id]);
        $store = \core\di::get(source_selection_store::class);
        $store->set_selection_for_context($coursecontext->id, [
            $globaldocument->get_id() => source_selection_store::MODE_FULL,
            $otherdocument->get_id() => source_selection_store::MODE_FULL,
        ]);
        $store->set_selection_for_context($othercoursecontext->id, [
            $document->get_id() => source_selection_store::MODE_FULL,
            $otherdocument->get_id() => source_selection_store::MODE_FULL,
        ]);

        remove_course_contents($course->id, false);

        $this->assertFalse($DB->record_exists('local_ai_content_sources', ['id' => $document->get_id()]));
        $this->assertFalse($DB->record_exists('local_ai_content_sources', ['id' => $modulesource->get_id()]));
        $this->assertTrue($DB->record_exists('local_ai_content_sources', ['id' => $external->get_id()]));
        $this->assertTrue($DB->record_exists('local_ai_content_sources', ['id' => $otherdocument->get_id()]));
        $this->assertTrue($DB->record_exists('local_ai_content_sources', ['id' => $globaldocument->get_id()]));
        $this->assertSame([], $store->get_modes_for_context($coursecontext->id));
        $this->assertSame(
            [$otherdocument->get_id() => source_selection_store::MODE_FULL],
            $store->get_modes_for_context($othercoursecontext->id)
        );
        $tasks = $DB->get_records('task_adhoc', ['classname' => '\\' . delete_vectors_adhoc::class]);
        $this->assertCount(1, $tasks);
        $this->assertSame([$document->get_id()], json_decode(reset($tasks)->customdata)->sourceids);
    }

    /**
     * Deleting a course still deletes all its sources, the observer running after the hook does not fail.
     */
    public function test_course_deletion_deletes_all_course_sources(): void {
        global $DB;

        $this->resetAfterTest();
        /** @var \local_ai_content_generator $generator */
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $course = $this->getDataGenerator()->create_course();
        $coursecontext = \context_course::instance($course->id);
        $generator->create_source(['contextid' => $coursecontext->id]);
        $generator->create_source(['contextid' => $coursecontext->id, 'sourcetype' => source::TYPE_EXTERNAL]);

        delete_course($course, false, false);

        $this->assertFalse($DB->record_exists('local_ai_content_sources', ['contextid' => $coursecontext->id]));
    }
}
