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
 * Immutable state of the source-selection UI of a context: the selectable sources, the saved selection, whether the
 * current user may change it and the lengths above which complete contents are warned about.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
final class source_selection_overview {
    /**
     * Constructor.
     */
    public function __construct(
        /** @var selectable_source_groups The selectable sources, grouped by where they come from. */
        public readonly selectable_source_groups $groups,
        /** @var source_selection The saved selection of the context. */
        public readonly source_selection $selection,
        /** @var bool Whether the current user may change the selection. */
        public readonly bool $canselect,
        /** @var bool Whether the current user may use the global sources. */
        public readonly bool $canuseglobalsources,
        /** @var int Length of a single complete content above which the UI warns, 0 disables the warning. */
        public readonly int $fullcontentwarnchars,
        /** @var int Total length of all complete contents above which the UI warns, 0 disables the warning. */
        public readonly int $fullcontenttotalwarnchars,
        /** @var bool Whether the current user may manage the sources of the course of the context. */
        public readonly bool $canmanagesources,
    ) {
    }

    /**
     * Export to the API representation.
     *
     * @return array The groups in the format of {@see selectable_source_groups::to_array()}, the selection in the format of
     *  {@see source_selection::to_array()}, canSelect, canUseGlobalSources, fullContentWarnChars,
     *  fullContentTotalWarnChars and canManageSources.
     */
    public function to_array(): array {
        return $this->groups->to_array() + $this->selection->to_array() + [
            'canSelect' => $this->canselect,
            'canUseGlobalSources' => $this->canuseglobalsources,
            'fullContentWarnChars' => $this->fullcontentwarnchars,
            'fullContentTotalWarnChars' => $this->fullcontenttotalwarnchars,
            'canManageSources' => $this->canmanagesources,
        ];
    }
}
