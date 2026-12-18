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

namespace local_ai_content;

use local_ai_content\local\source;
use local_ai_content\local\source_selection_store;

/**
 * Tests for context_sources.
 *
 * @package    local_ai_content
 * @category   test
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[\PHPUnit\Framework\Attributes\CoversClass(context_sources::class)]
#[\PHPUnit\Framework\Attributes\CoversClass(selected_sources::class)]
final class context_sources_test extends \advanced_testcase {
    /**
     * The stored selection of a context is returned with the selection mode of every source, other contexts are ignored.
     */
    public function test_get_selection(): void {
        $this->resetAfterTest();
        $course = $this->getDataGenerator()->create_course();
        $coursecontext = \context_course::instance($course->id);
        $page = $this->getDataGenerator()->create_module('page', ['course' => $course->id]);
        $forum = $this->getDataGenerator()->create_module('forum', ['course' => $course->id]);
        $pagecontext = \context_module::instance($page->cmid);
        $forumcontext = \context_module::instance($forum->cmid);
        /** @var \local_ai_content_generator $generator */
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $fullsource = $generator->create_source([
            'contextid' => $coursecontext->id,
            'sourcetype' => source::TYPE_MODULE,
            'cmid' => $page->cmid,
        ]);
        $searchsource = $generator->create_source([
            'contextid' => $coursecontext->id,
            'sourcetype' => source::TYPE_MODULE,
            'cmid' => $forum->cmid,
        ]);
        $store = \core\di::get(source_selection_store::class);
        $store->set_selection_for_context($pagecontext->id, [
            $searchsource->get_id() => source_selection_store::MODE_SEARCH,
            $fullsource->get_id() => source_selection_store::MODE_FULL,
        ]);
        $store->set_selection_for_context($forumcontext->id, [$searchsource->get_id() => source_selection_store::MODE_FULL]);

        $selection = \core\di::get(context_sources::class)->get_selection($pagecontext);

        $expectedids = [$fullsource->get_id(), $searchsource->get_id()];
        sort($expectedids);
        $this->assertFalse($selection->is_empty());
        $this->assertSame($expectedids, $selection->get_sourceids());
        $this->assertSame($expectedids, array_keys($selection->get_all()));
        $this->assertSame(selection_mode::FULL, $selection->get_mode($fullsource->get_id()));
        $this->assertSame(selection_mode::SEARCH, $selection->get_mode($searchsource->get_id()));
        $this->assertSame([$fullsource->get_id()], array_keys($selection->get_by_mode(selection_mode::FULL)));
        $this->assertSame([$searchsource->get_id()], array_keys($selection->get_by_mode(selection_mode::SEARCH)));
        $this->assertSame(selection_mode::FULL, $selection->get_all()[$fullsource->get_id()]->mode);
    }

    /**
     * A context without a stored selection gets an empty selection.
     */
    public function test_get_selection_empty(): void {
        $this->resetAfterTest();
        $course = $this->getDataGenerator()->create_course();

        $selection = \core\di::get(context_sources::class)->get_selection(\context_course::instance($course->id));

        $this->assertTrue($selection->is_empty());
        $this->assertSame([], $selection->get_sourceids());
        $this->assertSame([], $selection->get_all());
        $this->assertNull($selection->get_mode(42));
    }

    /**
     * A parsed selection is saved for the context; sources the user may not use with the requested mode are dropped.
     */
    public function test_parse_and_save_selection(): void {
        $this->resetAfterTest();
        $course = $this->getDataGenerator()->create_course();
        $coursecontext = \context_course::instance($course->id);
        $this->setUser($this->getDataGenerator()->create_and_enrol($course, 'editingteacher'));
        /** @var \local_ai_content_generator $generator */
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $indexed = $generator->create_source(['contextid' => $coursecontext->id]);
        $generator->create_model_index(['sourceid' => $indexed->get_id()]);
        // Sources without index can only be selected with their complete content.
        $notindexed = $generator->create_source(['contextid' => $coursecontext->id]);
        $contextsources = \core\di::get(context_sources::class);

        $requested = $contextsources->parse_selection([
            ['id' => $indexed->get_id(), 'mode' => 'search'],
            ['id' => $notindexed->get_id(), 'mode' => 'search'],
        ]);
        $stored = $contextsources->save_selection($coursecontext, $requested);

        $this->assertSame([$indexed->get_id(), $notindexed->get_id()], $requested->get_sourceids());
        $this->assertSame([$indexed->get_id()], $stored->get_sourceids());
        $this->assertSame(selection_mode::SEARCH, $stored->get_mode($indexed->get_id()));
        $this->assertSame([$indexed->get_id()], $contextsources->get_selection($coursecontext)->get_sourceids());
    }
}
