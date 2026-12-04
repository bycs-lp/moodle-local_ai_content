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
 * Immutable rows of the course modules of a course listed in a source UI, with the course sections containing them.
 *
 * Built by {@see course_structure::get_module_rows()}.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
final class course_module_rows {
    /**
     * Constructor.
     */
    public function __construct(
        /** @var course_module_row[] The rows in the order of the course page. */
        public readonly array $rows = [],
        /** @var course_section_row[] The sections containing at least one row, empty if the format has none. */
        public readonly array $sections = [],
    ) {
    }
}
