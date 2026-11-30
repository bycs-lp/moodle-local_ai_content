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
}


