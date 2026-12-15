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
}
