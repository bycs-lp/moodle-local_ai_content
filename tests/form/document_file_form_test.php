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

/**
 * Tests for the modal form choosing the file of a document.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[\PHPUnit\Framework\Attributes\CoversClass(document_file_form::class)]
final class document_file_form_test extends \advanced_testcase {
    /**
     * Submitting the form returns the draft item id and the name of the uploaded file without storing anything else.
     */
    public function test_process_dynamic_submission(): void {
        $this->resetAfterTest();
        $course = $this->getDataGenerator()->create_course();
        $contextid = \core\context\course::instance($course->id)->id;
        $this->setUser($this->getDataGenerator()->create_and_enrol($course, 'editingteacher'));
        /** @var \local_ai_content_generator $generator */
        $generator = $this->getDataGenerator()->get_plugin_generator('local_ai_content');
        $draftitemid = $generator->create_draft_file('notes.txt', 'Text');

        $ajaxdata = document_file_form::mock_ajax_submit(['contextid' => $contextid, 'documentfile' => $draftitemid]);
        $form = new document_file_form(null, null, 'post', '', [], true, $ajaxdata);
        $form->set_data_for_dynamic_submission();

        $this->assertTrue($form->is_validated());
        $this->assertSame(['draftItemId' => $draftitemid, 'fileName' => 'notes.txt'], $form->process_dynamic_submission());
    }

    /**
     * Students may not open the form.
     */
    public function test_form_without_capability(): void {
        $this->resetAfterTest();
        $course = $this->getDataGenerator()->create_course();
        $contextid = \core\context\course::instance($course->id)->id;
        $this->setUser($this->getDataGenerator()->create_and_enrol($course, 'student'));

        $this->expectException(\core\exception\access_denied_exception::class);
        new document_file_form(null, null, 'post', '', [], true, ['contextid' => $contextid]);
    }
}
