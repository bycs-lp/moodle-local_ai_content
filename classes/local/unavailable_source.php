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
 * Immutable selected source which could not be used for a RAG request.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
final class unavailable_source {
    /**
     * Constructor.
     */
    public function __construct(
        /** @var int The id of the source. */
        public readonly int $sourceid,
        /** @var string The name of the source shown to the user. */
        public readonly string $name,
        /** @var string Why the source could not be used, one of the rag_result::UNAVAILABLE_* constants. */
        public readonly string $reason,
    ) {
    }

    /**
     * Export to the API representation.
     *
     * @return array{sourceId: int, name: string, reason: string} The unavailable source.
     */
    public function to_array(): array {
        return ['sourceId' => $this->sourceid, 'name' => $this->name, 'reason' => $this->reason];
    }
}
