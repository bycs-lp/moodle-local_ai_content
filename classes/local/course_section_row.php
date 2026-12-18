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
 * Immutable course section grouping the activities listed in the source UIs (source selection and source management).
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
final class course_section_row {
    /**
     * Constructor.
     */
    public function __construct(
        /** @var int The id of the course section. */
        public readonly int $id,
        /** @var string The name of the course section. */
        public readonly string $name,
    ) {
    }

    /**
     * Export to the API representation.
     *
     * @return array{id: int, name: string} The section.
     */
    public function to_array(): array {
        return ['id' => $this->id, 'name' => $this->name];
    }
}
