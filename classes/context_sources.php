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

use local_ai_content\exception\validation_failed_exception;
use local_ai_content\local\source_selection_service;
use local_ai_content\local\source_selection_store;

/**
 * Public API for other plugins to read and save the sources selected for a context in the source selector.
 *
 * The selection is returned as stored. Whether the current user may actually use a selected source (it is still shared, the
 * user can access it, it is indexed for the embedding model of the user) is only decided when the content is added to an AI
 * request.
 *
 * Plugins embedding the source selector into a form use the form element {@see form\source_selector_element}, which
 * validates the submitted selection, and save it with {@see self::save_selection()} when processing the form.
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
        /** @var source_selection_service Service validating and saving source selections. */
        private readonly source_selection_service $selectionservice,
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
        return $this->to_selected_sources($this->selectionstore->get_modes_for_context($context->id));
    }

    /**
     * Parse a selection as submitted by the source selector: a list of ['id' => source id, 'mode' => selection mode].
     *
     * @param mixed $selectedsources The submitted selection, e.g. decoded from JSON.
     * @return selected_sources The requested selection, not yet checked against the sources the user may use.
     * @throws validation_failed_exception If the selection is malformed.
     */
    public function parse_selection(mixed $selectedsources): selected_sources {
        return $this->to_selected_sources($this->selectionservice->parse_selection($selectedsources));
    }

    /**
     * Save (replace) the selection of a context for the current user.
     *
     * The current user needs the capability local/ai_content:selectsources in the context. Sources the user may not use or
     * not use with the requested mode are dropped.
     *
     * @param \core\context $context The context the sources are selected for.
     * @param selected_sources $selection The requested selection, e.g. the value of a {@see form\source_selector_element}.
     * @return selected_sources The selection as stored.
     */
    public function save_selection(\core\context $context, selected_sources $selection): selected_sources {
        $requestedmodes = array_map(
            static fn(selected_source $source): string => $source->mode->value,
            $selection->get_all(),
        );
        return $this->to_selected_sources($this->selectionservice->save_selection($context, $requestedmodes)->modes);
    }

    /**
     * Build the public representation of a selection.
     *
     * @param array<int, string> $modes The selection mode (source_selection_store::MODE_*) indexed by source id.
     * @return selected_sources The selected sources.
     */
    private function to_selected_sources(array $modes): selected_sources {
        $sources = [];
        foreach ($modes as $sourceid => $mode) {
            $sources[] = new selected_source($sourceid, selection_mode::from($mode));
        }
        return new selected_sources($sources);
    }
}
