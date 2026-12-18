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

import {closeModal, openReactModal} from '../modal';
import {pluginString, StringsProvider} from '../strings';
import {StringButton} from './Common';

/** The decision of the user: save the changes, discard them or keep editing. */
export type UnsavedChangesDecision = 'save' | 'discard' | 'cancel';

/** What the dialog shows and where it reports the decision. */
type DialogProps = {
    /** The question shown to the user. */
    question: string;
    /** Whether saving is offered. */
    canSave: boolean;
    /** Called with the decision of the user. */
    onDecide: (decision: UnsavedChangesDecision) => void;
};

/**
 * Render the question and the buttons of the decisions.
 *
 * @param props The question, whether saving is offered and the callback receiving the decision.
 * @returns Dialog UI.
 */
function UnsavedChangesDialog({question, canSave, onDecide}: DialogProps) {
    return (
        <StringsProvider>
            <p>{question}</p>
            <div className='d-flex justify-content-end gap-2'>
                <StringButton
                    variant='outline-danger'
                    // With saving offered, discarding is set apart from the other decisions.
                    className={canSave ? 'me-auto' : undefined}
                    identifier={canSave ? 'selector_dontsave' : 'selector_discard'}
                    onClick={() => {
                        onDecide('discard');
                    }}
                />
                <StringButton
                    variant='secondary'
                    identifier='cancel'
                    component='core'
                    onClick={() => {
                        onDecide('cancel');
                    }}
                />
                {canSave && (
                    <StringButton
                        variant='primary'
                        identifier='save'
                        component='core'
                        onClick={() => {
                            onDecide('save');
                        }}
                    />
                )}
            </div>
        </StringsProvider>
    );
}

/**
 * Ask what to do with the unsaved changes of the selection.
 *
 * @param options Whether saving is offered: when closing the modal selector the user can save, the selector embedded into
 * a page only asks before discarding the changes with its button.
 * @returns The decision of the user; closing the dialog with its close button or the Escape key keeps editing.
 */
export const confirmUnsavedChanges = async ({canSave}: {canSave: boolean}): Promise<UnsavedChangesDecision> => {
    const question = await pluginString(canSave ? 'selector_unsavedchanges_confirm' : 'selector_discardchanges_confirm');
    const title = await pluginString('selector_unsavedchanges');

    return new Promise<UnsavedChangesDecision>(resolve => {
        void openReactModal(
            {
                title,
                small: true,
                noFooter: true,
                // Only the first decision counts, so hiding after a button has been clicked changes nothing.
                onHidden() {
                    resolve('cancel');
                },
            },
            UnsavedChangesDialog,
            modal => ({
                question,
                canSave,
                onDecide(decision: UnsavedChangesDecision) {
                    resolve(decision);
                    void closeModal(modal);
                },
            }),
        );
    });
};
