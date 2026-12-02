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
 * Tests for the source_selection value object.
 *
 * @package    local_ai_content
 * @category   test
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[\PHPUnit\Framework\Attributes\CoversClass(source_selection::class)]
final class source_selection_test extends \basic_testcase {
    /**
     * The selection is sorted by source id and exported as comma-separated ids of all and of the complete sources.
     */
    public function test_sorted_ids_and_api_representation(): void {
        $selection = new source_selection([
            9 => source_selection_store::MODE_SEARCH,
            3 => source_selection_store::MODE_FULL,
            5 => source_selection_store::MODE_SEARCH,
        ]);

        $this->assertSame([3, 5, 9], $selection->get_sourceids());
        $this->assertSame([3], $selection->get_full_sourceids());
        $this->assertSame(['selectedSourceIds' => '3,5,9', 'fullSourceIds' => '3'], $selection->to_array());
    }

    /**
     * An empty selection is exported as empty strings.
     */
    public function test_empty_selection(): void {
        $selection = new source_selection([]);

        $this->assertSame([], $selection->get_sourceids());
        $this->assertSame(['selectedSourceIds' => '', 'fullSourceIds' => ''], $selection->to_array());
    }
}
