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

use local_ai_content\local\source_selection_store;

/**
 * Public API for other plugins to read the sources selected for a context in the source selector.
 *
 * The selection is returned as stored. Whether the current user may actually use a selected source (it is still shared, the
 * user can access it, it is indexed for the embedding model of the user) is only decided when the content is added to an AI
 * request.
 *
 * Obtain it via dependency injection.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class context_sources {
    /**
     * Constructor.
     */
    public function __construct(
        /** @var source_selection_store Store of the source selections of contexts. */
        private readonly source_selection_store $selectionstore,
    ) {
    }

    /**
     * Return the sources selected for a context with their selection mode.
     *
     * @param \core\context $context The context the sources are selected for (e.g. the context of the AI chat block or of
     *  the question bank).
     * @return selected_sources The selected sources, empty if nothing is selected.
     */
    public function get_selection(\core\context $context): selected_sources {
        $sources = [];
        foreach ($this->selectionstore->get_modes_for_context($context->id) as $sourceid => $mode) {
            $sources[] = new selected_source($sourceid, selection_mode::from($mode));
        }
        return new selected_sources($sources);
    }
}
