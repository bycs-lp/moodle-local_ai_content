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

namespace local_ai_content\form;

use local_ai_content\context_sources;
use local_ai_content\exception\validation_failed_exception;
use local_ai_content\selected_source;
use local_ai_content\selected_sources;
use local_ai_content\selection_mode;

defined('MOODLE_INTERNAL') || die();

global $CFG;
require_once($CFG->libdir . '/formslib.php');

/**
 * Form element embedding the source selector of a context into a Moodle form.
 *
 * The selection is a value of the form: the element shows the selection stored for the context (or the one set with
 * set_data() or submitted before), validates the submitted selection and exports it as {@see selected_sources}. Nothing is
 * saved while the user edits the form; the form saves the selection when it is processed:
 *
 * <code>
 * source_selector_element::register();
 * $mform->addElement(source_selector_element::TYPE, 'sources', get_string(...), ['context' => $context]);
 * ...
 * $data = $form->get_data();
 * $stored = \core\di::get(\local_ai_content\context_sources::class)->save_selection($context, $data->sources);
 * </code>
 *
 * The element cannot be part of a group.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class source_selector_element extends \HTML_QuickForm_input {
    /** @var string The type of the element, see {@see self::register()}. */
    public const TYPE = 'local_ai_content_source_selector';

    /** @var string The help button of the element, set by MoodleQuickForm::addHelpButton(). */
    public $_helpbutton = '';

    /** @var \core\context The context the sources are selected for. */
    private \core\context $context;

    /** @var selection_mode How a newly selected source is used, if the source supports it. */
    private selection_mode $defaultmode;

    /**
     * Register the element type, call it before adding the element to a form.
     */
    public static function register(): void {
        \MoodleQuickForm::registerElementType(self::TYPE, __FILE__, self::class);
    }

    /**
     * Constructor.
     *
     * @param ?string $elementname The name of the element.
     * @param ?string $elementlabel The label of the element.
     * @param ?array $options The options: "context" (\core\context, required) the context the sources are selected for,
     *  "defaultmode" (selection_mode, default search) how a newly selected source is used.
     */
    public function __construct($elementname = null, $elementlabel = null, $options = null) {
        parent::__construct($elementname, $elementlabel);
        $this->_type = self::TYPE;
        $this->updateAttributes(['type' => 'hidden']);
        // QuickForm constructs every element once without arguments before calling the constructor with the arguments.
        if ($options === null) {
            return;
        }

        $this->context = $options['context'];
        $this->defaultmode = $options['defaultmode'] ?? selection_mode::SEARCH;
        // Shown unless the form sets or receives another selection.
        $this->setValue(\core\di::get(context_sources::class)->get_selection($this->context));
    }

    /**
     * Set the selection, as JSON as submitted or as selected sources (e.g. set by set_data()).
     *
     * @param string|selected_sources $value The selection.
     */
    #[\Override]
    public function setValue($value) {
        if ($value instanceof selected_sources) {
            $value = json_encode(array_values(array_map(
                static fn(selected_source $source): array => ['id' => $source->sourceid, 'mode' => $source->mode->value],
                $value->get_all(),
            )));
        }
        parent::setValue($value);
    }

    /**
     * Return the help button of the element.
     *
     * @return string The HTML of the help button.
     */
    public function getHelpButton(): string {
        return $this->_helpbutton;
    }

    /**
     * Validate the submitted selection.
     *
     * @param mixed $value The submitted JSON.
     * @return ?string The error message, null if the selection is valid.
     */
    public function validateSubmitValue($value): ?string {
        try {
            $this->parse($value);
        } catch (validation_failed_exception) {
            return get_string('selector_invalidselection', 'local_ai_content');
        }
        return null;
    }

    /**
     * Export the submitted (or initial) selection as {@see selected_sources}.
     *
     * @param array $submitvalues The submitted values.
     * @param bool $assoc Whether to return the value as array indexed by the element name.
     * @return mixed The selection.
     */
    #[\Override]
    public function exportValue(&$submitvalues, $assoc = false) {
        $value = $this->_findValue($submitvalues) ?? $this->getValue();
        try {
            $selection = $this->parse($value);
        } catch (validation_failed_exception) {
            // The form also exports its values while validating, a malformed selection is reported by validateSubmitValue().
            $selection = new selected_sources([]);
        }
        return $this->_prepareValue($selection, $assoc);
    }

    /**
     * Render the element with the label, help button and errors of form elements.
     *
     * @param \HTML_QuickForm_Renderer $renderer The form renderer.
     * @param bool $required Whether the element is required.
     * @param ?string $error The error of the element.
     */
    #[\Override]
    public function accept(&$renderer, $required = false, $error = null) {
        global $PAGE;

        $this->_generateId();
        $name = $this->getName();
        $id = $this->getAttribute('id');
        try {
            $selection = $this->parse($this->getValue());
        } catch (validation_failed_exception) {
            // The submitted selection is malformed, the error is shown; the selector starts without selection.
            $selection = new selected_sources([]);
        }

        /** @var \local_ai_content\output\renderer $output */
        $output = $PAGE->get_renderer('local_ai_content');
        $html = $output->render_from_template('local_ai_content/form_element_source_selector', [
            'label' => $this->getLabel(),
            'required' => $required,
            'advanced' => isset($renderer->_advancedElements[$name]),
            'helpbutton' => $this->getHelpButton(),
            'error' => $error,
            'element' => [
                'id' => $id,
                'name' => $name,
                'value' => $this->getValue(),
                'type' => self::TYPE,
                'wrapperid' => 'fitem_' . $id,
                'iderror' => 'id_error_' . $name,
                // The selector has its own title, the label belongs to no single input.
                'staticlabel' => true,
                'selectorhtml' => $output->source_selector_field($this->context, $this->defaultmode, $id, $selection),
            ],
        ]);

        // Like MoodleQuickForm_Renderer::renderElement() for elements rendered from a template.
        if (in_array($name, $renderer->_stopFieldsetElements) && $renderer->_fieldsetsOpen > 0) {
            $renderer->_html .= $renderer->_closeFieldsetTemplate;
            $renderer->_fieldsetsOpen--;
        }
        $renderer->_html .= $html;
    }

    /**
     * Parse a selection given as JSON.
     *
     * @param mixed $value The JSON of the selection.
     * @return selected_sources The selection.
     * @throws validation_failed_exception If the selection is malformed.
     */
    private function parse(mixed $value): selected_sources {
        return \core\di::get(context_sources::class)->parse_selection(
            is_string($value) ? json_decode($value, true) : null,
        );
    }
}
