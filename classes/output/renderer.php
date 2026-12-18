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

namespace local_ai_content\output;

use core\output\html_writer;
use local_ai_content\selected_source;
use local_ai_content\selected_sources;
use local_ai_content\selection_mode;

/**
 * Renderer of the source selector, the entry point for other plugins embedding it.
 *
 * The source selector is available in three variants:
 * - {@see self::source_selector_launcher()}: a button opening the selector in a modal, saving the selection itself.
 * - {@see self::source_selector_page()}: the selector embedded into a page with own save buttons, saving the selection itself.
 * - The form element {@see \local_ai_content\form\source_selector_element}: the selection is a form value, saved when the
 *   form is processed.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class renderer extends \plugin_renderer_base {
    /**
     * Render the button opening the source selector of a context in a modal.
     *
     * JavaScript can open the modal without the button with openSourceSelectorModal() of the ES module
     * local_ai_content/SourceSelectorModal or the AMD module local_ai_content/source_selector.
     *
     * @param \core\context $context The context the sources are selected for.
     * @param selection_mode $defaultmode How a newly selected source is used, if the source supports it.
     * @return string The HTML of the button.
     */
    public function source_selector_launcher(
        \core\context $context,
        selection_mode $defaultmode = selection_mode::SEARCH,
    ): string {
        // The template is also rendered by JavaScript, e.g. by the AI chat block.
        return $this->render_from_template('local_ai_content/source_selector', [
            'contextid' => $context->id,
            'defaultmode' => $defaultmode->value,
        ]);
    }

    /**
     * Render the source selector of a context embedded into a page, with buttons saving or discarding the changes.
     *
     * Do not use it inside of a form, use the form element {@see \local_ai_content\form\source_selector_element} instead.
     *
     * @param \core\context $context The context the sources are selected for.
     * @param selection_mode $defaultmode How a newly selected source is used, if the source supports it.
     * @return string The HTML of the selector.
     */
    public function source_selector_page(
        \core\context $context,
        selection_mode $defaultmode = selection_mode::SEARCH,
    ): string {
        return html_writer::react_component('@moodle/lms/local_ai_content/SourceSelectorPage', [
            'contextId' => $context->id,
            'defaultMode' => $defaultmode->value,
        ]);
    }

    /**
     * Render the source selector of a form element, which writes the selection into the hidden input of the element.
     *
     * @param \core\context $context The context the sources are selected for.
     * @param selection_mode $defaultmode How a newly selected source is used, if the source supports it.
     * @param string $inputid The id of the hidden input holding the selection.
     * @param selected_sources $selection The selection shown initially.
     * @return string The HTML of the selector.
     */
    public function source_selector_field(
        \core\context $context,
        selection_mode $defaultmode,
        string $inputid,
        selected_sources $selection,
    ): string {
        return html_writer::react_component('@moodle/lms/local_ai_content/SourceSelectorField', [
            'contextId' => $context->id,
            'defaultMode' => $defaultmode->value,
            'inputId' => $inputid,
            'initialSelection' => array_values(array_map(
                static fn(selected_source $source): array => ['id' => $source->sourceid, 'mode' => $source->mode->value],
                $selection->get_all(),
            )),
        ]);
    }
}
