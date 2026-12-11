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

use local_ai_content\exception\validation_failed_exception;
use local_ai_content\local\access_guard;
use local_ai_content\local\document_file_service;

/**
 * Modal form choosing the file of a document source with the file picker.
 *
 * The form only uploads the file into a draft area and returns the draft item id. The document is created or updated
 * by the document dialog of the source management, which sends the draft item id to the REST API.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class document_file_form extends \core_form\dynamic_form {
    /** @var string Name of the file picker element. */
    private const FIELD_FILE = 'documentfile';

    #[\Override]
    protected function get_context_for_dynamic_submission(): \core\context {
        return \core\context::instance_by_id($this->optional_param('contextid', 0, PARAM_INT));
    }

    /**
     * Return the context of the course whose sources are managed, after checking the access.
     *
     * @return \core\context\course The course context.
     */
    private function get_course_context(): \core\context\course {
        return \core\di::get(access_guard::class)->require_manage_access($this->get_context_for_dynamic_submission());
    }

    #[\Override]
    protected function check_access_for_dynamic_submission(): void {
        $this->get_course_context();
    }

    #[\Override]
    public function set_data_for_dynamic_submission(): void {
        $this->set_data(['contextid' => $this->get_context_for_dynamic_submission()->id]);
    }

    /**
     * Return the uploaded file in the draft area, which the document dialog sends to the REST API.
     *
     * @return array{draftItemId: int, fileName: string} The draft item id and the name of the file.
     */
    #[\Override]
    public function process_dynamic_submission(): array {
        $draftitemid = (int) $this->get_data()->{self::FIELD_FILE};
        $file = \core\di::get(document_file_service::class)->get_valid_draft_file($this->get_course_context(), $draftitemid);
        return ['draftItemId' => $draftitemid, 'fileName' => $file->get_filename()];
    }

    #[\Override]
    protected function get_page_url_for_dynamic_submission(): \moodle_url {
        return new \moodle_url('/local/ai_content/manage_sources.php', ['courseid' => $this->get_course_context()->instanceid]);
    }

    #[\Override]
    protected function definition(): void {
        $mform = $this->_form;
        $fileservice = \core\di::get(document_file_service::class);

        $mform->addElement('hidden', 'contextid');
        $mform->setType('contextid', PARAM_INT);

        $mform->addElement('filepicker', self::FIELD_FILE, get_string('documentfile', 'local_ai_content'), null, [
            'accepted_types' => $fileservice->get_accepted_types(),
            'maxbytes' => $fileservice->get_max_bytes($this->get_course_context()),
        ]);
        $mform->addRule(self::FIELD_FILE, null, 'required', null, 'client');
    }

    /**
     * Additionally checks the size and the type of the file, which the file picker only checks for some repositories.
     *
     * @param array $data Submitted data.
     * @param array $files Uploaded files.
     * @return array Errors keyed by element name.
     */
    #[\Override]
    public function validation($data, $files): array {
        $errors = parent::validation($data, $files);
        $fileservice = \core\di::get(document_file_service::class);
        try {
            $fileservice->get_valid_draft_file($this->get_course_context(), (int) $data[self::FIELD_FILE]);
        } catch (validation_failed_exception $e) {
            $errors[self::FIELD_FILE] = $e->failurecode === validation_failed_exception::CODE_REQUIRED
                ? get_string('required')
                : get_string('documentfile_invalid', 'local_ai_content', implode(' ', $fileservice->get_accepted_types()));
        }
        return $errors;
    }
}
