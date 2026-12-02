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
 * Immutable source selection of a context: the selected sources with their selection mode.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
final class source_selection {
    /** @var array<int, string> The selection mode (source_selection_store::MODE_*) indexed by source id, sorted by id. */
    public readonly array $modes;

    /**
     * Constructor.
     *
     * @param array<int, string> $modes The selection mode (source_selection_store::MODE_*) indexed by source id.
     */
    public function __construct(array $modes) {
        ksort($modes);
        $this->modes = $modes;
    }

    /**
     * Return the ids of all selected sources.
     *
     * @return int[] The source ids in ascending order.
     */
    public function get_sourceids(): array {
        return array_keys($this->modes);
    }

    /**
     * Return the ids of the sources selected with their complete content.
     *
     * @return int[] The source ids in ascending order.
     */
    public function get_full_sourceids(): array {
        return array_keys(array_filter(
            $this->modes,
            static fn(string $mode): bool => $mode === source_selection_store::MODE_FULL
        ));
    }

    /**
     * Export to the API representation.
     *
     * @return array{selectedSourceIds: string, fullSourceIds: string} The comma-separated ids of all selected sources and
     *  of the sources selected with their complete content.
     */
    public function to_array(): array {
        return [
            'selectedSourceIds' => implode(',', $this->get_sourceids()),
            'fullSourceIds' => implode(',', $this->get_full_sourceids()),
        ];
    }
}
