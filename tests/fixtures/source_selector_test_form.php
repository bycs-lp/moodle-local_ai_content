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

defined('MOODLE_INTERNAL') || die();

global $CFG;
require_once($CFG->libdir . '/formslib.php');

/**
 * Form with a source selector element, used by the tests of the element.
 *
 * @package    local_ai_content
 * @category   test
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class local_ai_content_source_selector_test_form extends \moodleform {
    #[\Override]
    protected function definition(): void {
        \local_ai_content\form\source_selector_element::register();
        $this->_form->addElement(
            \local_ai_content\form\source_selector_element::TYPE,
            'sources',
            'Sources',
            ['context' => $this->_customdata['context'], 'defaultmode' => \local_ai_content\selection_mode::FULL],
        );
    }

    /**
     * Return the error of the source selector element.
     *
     * @return ?string The error message, null if there is none.
     */
    public function get_sources_error(): ?string {
        return $this->_form->getElementError('sources');
    }
}
