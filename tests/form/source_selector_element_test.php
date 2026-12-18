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
use local_ai_content\local\source_selection_store;
use local_ai_content\selected_sources;
use local_ai_content\selection_mode;

defined('MOODLE_INTERNAL') || die();

global $CFG;
require_once(__DIR__ . '/../fixtures/source_selector_test_form.php');

/**
 * Tests for the form element embedding the source selector.
 *
 * @package    local_ai_content
 * @category   test
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[\PHPUnit\Framework\Attributes\CoversClass(source_selector_element::class)]
final class source_selector_element_test extends \advanced_testcase {
    /**
     * Without submission the element shows the selection stored for the context.
     */
    public function test_render_stored_selection(): void {
        global $PAGE;

        $this->resetAfterTest();
        $this->setAdminUser();
        $PAGE->set_url('/');
        $context = \context_system::instance();
        \core\di::get(source_selection_store::class)->set_selection_for_context($context->id, [
            7 => source_selection_store::MODE_FULL,
            3 => source_selection_store::MODE_SEARCH,
        ]);

        $html = (new \local_ai_content_source_selector_test_form(null, ['context' => $context]))->render();

        $this->assertStringContainsString(s('[{"id":3,"mode":"search"},{"id":7,"mode":"full"}]'), $html);
        $this->assertStringContainsString('@moodle/lms/local_ai_content/SourceSelectorField', $html);
        $this->assertStringContainsString(s('"defaultMode":"full"'), $html);
    }

    /**
     * A submitted selection is exported as selected sources, without saving it.
     */
    public function test_submitted_selection(): void {
        $this->resetAfterTest();
        $this->setAdminUser();
        $context = \context_system::instance();
        \local_ai_content_source_selector_test_form::mock_submit([
            'sources' => '[{"id":5,"mode":"full"},{"id":2,"mode":"search"}]',
        ]);

        $data = (new \local_ai_content_source_selector_test_form(null, ['context' => $context]))->get_data();

        $this->assertInstanceOf(selected_sources::class, $data->sources);
        $this->assertSame([2, 5], $data->sources->get_sourceids());
        $this->assertSame(selection_mode::FULL, $data->sources->get_mode(5));
        $this->assertTrue(\core\di::get(context_sources::class)->get_selection($context)->is_empty());
    }

    /**
     * A malformed selection is rejected with an error of the element.
     */
    public function test_malformed_selection(): void {
        $this->resetAfterTest();
        $this->setAdminUser();
        \local_ai_content_source_selector_test_form::mock_submit(['sources' => '[{"id":"x","mode":"full"}]']);
        $form = new \local_ai_content_source_selector_test_form(null, ['context' => \context_system::instance()]);

        $this->assertNull($form->get_data());
        $this->assertSame(get_string('selector_invalidselection', 'local_ai_content'), $form->get_sources_error());
    }
}
