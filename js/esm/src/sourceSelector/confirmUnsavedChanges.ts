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
 * Dialog asking what to do with unsaved changes of the source selection.
 *
 * @module     local_ai_content/sourceSelector/confirmUnsavedChanges
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {closeModal, openModal} from '../modal';
import {pluginString} from '../strings';

/** The decision of the user: save the changes, discard them or keep editing. */
export type UnsavedChangesDecision = 'save' | 'discard' | 'cancel';

/** The decisions offered by the buttons of the dialog, see the template local_ai_content/unsaved_changes_footer. */
const DECISIONS: UnsavedChangesDecision[] = ['save', 'discard', 'cancel'];

/**
 * Ask what to do with the unsaved changes of the selection.
 *
 * @param options Whether saving is offered: when closing the modal selector the user can save, the selector embedded into
 * a page only asks before discarding the changes with its button.
 * @returns The decision of the user; closing the dialog with its close button or the Escape key keeps editing.
 */
export const confirmUnsavedChanges = async ({canSave}: {canSave: boolean}): Promise<UnsavedChangesDecision> => {
    let resolveDecision: (decision: UnsavedChangesDecision) => void = () => undefined;
    const decision = new Promise<UnsavedChangesDecision>(resolve => {
        resolveDecision = resolve;
    });
    const question = await pluginString(canSave ? 'selector_unsavedchanges_confirm' : 'selector_discardchanges_confirm');

    const {modal, bodyRoot} = await openModal({
        title: await pluginString('selector_unsavedchanges'),
        small: true,
        footer: {
            template: 'local_ai_content/unsaved_changes_footer',
            context: {cansave: canSave},
            onAction(action) {
                const chosen = DECISIONS.find(candidate => candidate === action);
                // The buttons are clicked after the modal has been opened.
                if (chosen !== undefined) {
                    resolveDecision(chosen);
                    void closeModal(modal);
                }
            },
        },
        // Only the first decision counts, so hiding after a button has been clicked changes nothing.
        onHidden() {
            resolveDecision('cancel');
        },
    });
    // Plain text, so it is not interpreted as HTML.
    bodyRoot.textContent = question;

    return decision;
};
