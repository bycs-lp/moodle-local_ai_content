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

/**
 * Public API: the sources selected for a context, immutable.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
final class selected_sources {
    /** @var array<int, selected_source> The selected sources indexed by source id, sorted by source id. */
    private readonly array $sources;

    /**
     * Constructor.
     *
     * @param selected_source[] $sources The selected sources.
     */
    public function __construct(array $sources) {
        $indexed = [];
        foreach ($sources as $source) {
            $indexed[$source->sourceid] = $source;
        }
        ksort($indexed);
        $this->sources = $indexed;
    }

    /**
     * Whether no source is selected.
     *
     * @return bool True if no source is selected.
     */
    public function is_empty(): bool {
        return $this->sources === [];
    }

    /**
     * Return all selected sources.
     *
     * @return array<int, selected_source> The selected sources indexed by source id, sorted by source id.
     */
    public function get_all(): array {
        return $this->sources;
    }

    /**
     * Return the selected sources with a given selection mode.
     *
     * @param selection_mode $mode The selection mode.
     * @return array<int, selected_source> The selected sources with this mode indexed by source id, sorted by source id.
     */
    public function get_by_mode(selection_mode $mode): array {
        return array_filter($this->sources, static fn(selected_source $source): bool => $source->mode === $mode);
    }

    /**
     * Return the ids of all selected sources.
     *
     * The comma separated ids can be passed as request option "sourceids" to local_ai_manager, local_ai_content then adds
     * the content of these sources to the request.
     *
     * @return int[] The source ids, sorted.
     */
    public function get_sourceids(): array {
        return array_keys($this->sources);
    }

    /**
     * Return the selection mode of a source.
     *
     * @param int $sourceid The source id.
     * @return ?selection_mode The selection mode, null if the source is not selected.
     */
    public function get_mode(int $sourceid): ?selection_mode {
        return $this->sources[$sourceid]->mode ?? null;
    }
}
