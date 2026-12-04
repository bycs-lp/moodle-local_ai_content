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

/**
 * Tests for source model persistence.
 *
 * @package    local_ai_content
 * @category   test
 * @copyright  2026 ISB Bayern
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[\PHPUnit\Framework\Attributes\CoversClass(source::class)]
final class source_test extends \advanced_testcase {
    /**
     * Ensure the fields of external sources are persisted.
     */
    public function test_store_persists_external_fields(): void {
        $this->resetAfterTest();

        $user = $this->getDataGenerator()->create_user();
        $this->setUser($user);

        $source = new source();
        $source->set_contextid(\core\context\system::instance()->id);
        $source->set_sourcetype(source::TYPE_EXTERNAL);
        $source->set_name('External source');
        $source->set_enabled(true);
        $source->set_externalcollection('external_collection');
        $source->set_externalmodel('embedding-model');
        $source->store();

        $reloaded = source::get_record(['id' => $source->get_id()]);

        $this->assertNotNull($reloaded);
        $this->assertSame('external_collection', $reloaded->get_externalcollection());
        $this->assertSame('embedding-model', $reloaded->get_externalmodel());
    }

    /**
     * A new source keeps the given creator, creation time and content length, the modification time is the current time.
     */
    public function test_store_keeps_given_creation_data_on_insert(): void {
        $this->resetAfterTest();
        $this->mock_clock_with_frozen(2000);
        $creator = $this->getDataGenerator()->create_user();
        $this->setUser($this->getDataGenerator()->create_user());

        $source = new source();
        $source->set_contextid(\core\context\system::instance()->id);
        $source->set_sourcetype(source::TYPE_MODULE);
        $source->set_usermodified((int) $creator->id);
        $source->set_timecreated(1000);
        $source->set_contentlength(42);
        $source->store();

        $reloaded = source::get_record(['id' => $source->get_id()]);
        $this->assertSame((int) $creator->id, $reloaded->get_usermodified());
        $this->assertSame(1000, $reloaded->get_timecreated());
        $this->assertSame(2000, $reloaded->get_timemodified());
        $this->assertSame(42, $reloaded->get_contentlength());
    }

    /**
     * A new source without creation time is created now.
     */
    public function test_store_sets_creation_time_on_insert(): void {
        $this->resetAfterTest();
        $this->mock_clock_with_frozen(2000);

        $source = new source();
        $source->set_contextid(\core\context\system::instance()->id);
        $source->store();

        $this->assertSame(2000, source::get_record(['id' => $source->get_id()])->get_timecreated());
    }

    /**
     * A module source without course module gets no derived URL.
     */
    public function test_get_effective_citation_without_cmid(): void {
        $this->resetAfterTest();
        $course = $this->getDataGenerator()->create_course();
        /** @var \local_ai_content_generator $generator */
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $source = $generator->create_source([
            'contextid' => \core\context\course::instance($course->id)->id,
            'sourcetype' => source::TYPE_MODULE,
            'name' => 'Module without cm',
        ]);

        $citation = $source->get_effective_citation();

        $this->assertSame('Module without cm', $citation->get_title());
        $this->assertSame('', $citation->get_url());
    }

    /**
     * A module source derives the view URL of its course module without preloading.
     */
    public function test_get_effective_citation_derives_module_url(): void {
        $this->resetAfterTest();
        $course = $this->getDataGenerator()->create_course();
        $page = $this->getDataGenerator()->create_module('page', ['course' => $course->id]);
        /** @var \local_ai_content_generator $generator */
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $source = $generator->create_source([
            'contextid' => \core\context\module::instance($page->cmid)->id,
            'sourcetype' => source::TYPE_MODULE,
            'cmid' => (int) $page->cmid,
        ]);

        $this->assertSame(
            (new \moodle_url('/mod/page/view.php', ['id' => $page->cmid]))->out(false),
            $source->get_effective_citation()->get_url()
        );
    }

    /**
     * Preloading resolves the module URLs of many sources with one query, the citations then need no DB access.
     */
    public function test_preload_module_urls(): void {
        global $DB;
        $this->resetAfterTest();
        $course = $this->getDataGenerator()->create_course();
        $page = $this->getDataGenerator()->create_module('page', ['course' => $course->id]);
        $assign = $this->getDataGenerator()->create_module('assign', ['course' => $course->id]);
        $deleted = $this->getDataGenerator()->create_module('page', ['course' => $course->id]);
        /** @var \local_ai_content_generator $generator */
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $coursecontextid = \core\context\course::instance($course->id)->id;
        $created = [];
        foreach ([$page, $assign, $deleted] as $module) {
            $created[] = $generator->create_source([
                'contextid' => \core\context\module::instance($module->cmid)->id,
                'sourcetype' => source::TYPE_MODULE,
                'cmid' => (int) $module->cmid,
            ]);
        }
        $created[] = $generator->create_source(['contextid' => $coursecontextid, 'sourcetype' => source::TYPE_MODULE]);
        $created[] = $generator->create_source(['contextid' => $coursecontextid, 'sourcetype' => source::TYPE_DOCUMENT]);
        // Simulate inconsistent data: the course module of a source does not exist anymore.
        $DB->delete_records('course_modules', ['id' => $deleted->cmid]);
        $sources = source::get_records_by_ids(array_map(fn(source $source): int => $source->get_id(), $created));

        $reads = $DB->perf_get_reads();
        source::preload_module_urls($sources);
        $this->assertSame(1, $DB->perf_get_reads() - $reads);

        $reads = $DB->perf_get_reads();
        $urls = array_map(fn(source $source): string => $source->get_effective_citation()->get_url(), $sources);
        $this->assertSame(0, $DB->perf_get_reads() - $reads);
        $this->assertSame((new \moodle_url('/mod/page/view.php', ['id' => $page->cmid]))->out(false), $urls[$created[0]->get_id()]);
        $this->assertSame(
            (new \moodle_url('/mod/assign/view.php', ['id' => $assign->cmid]))->out(false),
            $urls[$created[1]->get_id()]
        );
        $this->assertSame('', $urls[$created[2]->get_id()]);
        $this->assertSame('', $urls[$created[3]->get_id()]);
        $this->assertSame('', $urls[$created[4]->get_id()]);
    }
}
