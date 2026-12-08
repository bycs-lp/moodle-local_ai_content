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

/**
 * Modal form choosing the file of a document with the Moodle file picker.
 *
 * The file picker checks the upload limits, the file types and runs the virus scan; it offers all repositories of the
 * user. The form only uploads the file into a draft area, the document dialog sends the draft item id to the REST API.
 *
 * @module     local_ai_content/sourceManager/chooseDocumentFile
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import type {UploadedFile} from '../api/types';
import {pluginString} from '../strings';
import {requireAsync} from '@moodle/lms/core/amd';
import Pending from '@moodle/lms/core/pending';

/** The parts of an instance of the AMD module core_form/modalform used here, see modal.ts for why it is typed locally. */
type ModalForm = {
    events: {FORM_SUBMITTED: string};
    addEventListener: (event: string, listener: (event: CustomEvent<UploadedFile>) => void) => void;
    show: () => Promise<void>;
};

/** The AMD module core_form/modalform. */
type ModalFormClass = new (config: {
    formClass: string;
    args: Record<string, number>;
    modalConfig: {title: string};
    returnFocus: HTMLElement | null;
}) => ModalForm;

/**
 * Open the modal form choosing the file of a document.
 *
 * @param contextId The id of the course context.
 * @param returnFocus The element focused again when the modal form is closed.
 * @param onChosen Called with the uploaded file when the form is submitted.
 */
export const chooseDocumentFile = async (
    contextId: number,
    returnFocus: HTMLElement | null,
    onChosen: (file: UploadedFile) => void,
): Promise<void> => {
    const pending = new Pending('local_ai_content/chooseDocumentFile:open');
    try {
        const ModalFormModule = await requireAsync<ModalFormClass>('core_form/modalform');
        const form = new ModalFormModule({
            formClass: String.raw`local_ai_content\form\document_file_form`,
            args: {contextid: contextId},
            modalConfig: {title: await pluginString('manager_documentfile_choose')},
            returnFocus,
        });
        form.addEventListener(form.events.FORM_SUBMITTED, event => {
            onChosen(event.detail);
        });
        await form.show();
    } finally {
        pending.resolve();
    }
};

