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
 * Tests for the API representation of the index state of an embedding model.
 *
 * @package    local_ai_content
 * @category   test
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[\PHPUnit\Framework\Attributes\CoversClass(model_index_state::class)]
final class model_index_state_test extends \advanced_testcase {
    /**
     * Times are returned in ISO 8601 with the timezone of the current user, missing times as null.
     */
    public function test_to_array_times(): void {
        $this->resetAfterTest();
        $this->setUser($this->getDataGenerator()->create_user(['timezone' => 'Europe/Berlin']));
        $timestamp = gmmktime(10, 30, 0, 5, 19, 2026);

        $state = (new model_index_state('model', model_index::STATUS_INDEXED, $timestamp))->to_array();
        $nostate = (new model_index_state('model', model_index::STATUS_QUEUED, 0))->to_array();

        $this->assertSame('2026-05-19T12:30:00+02:00', $state['lastIndexedAt']);
        $this->assertSame(userdate($timestamp, get_string('strftimedatetimeshort', 'langconfig')), $state['lastIndexedLabel']);
        $this->assertNull($nostate['lastIndexedAt']);
        $this->assertNull($nostate['lastIndexedLabel']);
    }
}

