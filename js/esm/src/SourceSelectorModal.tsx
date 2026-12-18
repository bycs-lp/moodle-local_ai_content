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
 * The source selector in a modal, opened by any button of a page. The selection is saved via the REST API.
 *
 * AMD modules open it with openSourceSelectorModal() of local_ai_content/source_selector.
 *
 * @module     local_ai_content/SourceSelectorModal
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {useEffect, useRef} from 'react';
import type {SelectionMode} from './api/types';
import type {MoodleModal} from './coreModules';
import {closeModal, openReactModal} from './modal';
import {StringButton} from './sourceSelector/Common';
import {confirmUnsavedChanges} from './sourceSelector/confirmUnsavedChanges';
import {SaveActions} from './sourceSelector/SaveActions';
import {SelectorPanel} from './sourceSelector/SelectorPanel';
import {useSavedSelection} from './sourceSelector/useSavedSelection';
import {pluginString, StringsProvider} from './strings';

/** Options of {@link openSourceSelectorModal}. */
export type SourceSelectorModalOptions = {
    /** How a newly selected source is used, if the source supports it; "search" by default. */
    defaultMode?: SelectionMode;
};

/** Props of the content of the modal. */
type ModalSelectorProps = {
    contextId: number;
    defaultMode: SelectionMode;
    /** The modal the selector is shown in. */
    modal: MoodleModal;
    /** Register the function deciding whether the modal may close with its close button or the Escape key. */
    onCloseRequestChange: (decide: () => boolean) => void;
};

/**
 * Render the selector in the modal and ask before unsaved changes are lost when it is closed.
 *
 * @param props Component props.
 * @returns Selector UI.
 */
function ModalSelector({contextId, defaultMode, modal, onCloseRequestChange}: ModalSelectorProps) {
    const {editor, saving, save} = useSavedSelection(contextId, defaultMode);
    /** Whether the confirmation asking about the unsaved changes is shown. */
    const confirmingReference = useRef<boolean>(false);

    const close = async () => {
        if (editor.changed) {
            // The confirmation may already be shown, e.g. after a second click on the close button.
            if (confirmingReference.current) {
                return;
            }

            confirmingReference.current = true;
            let decision;
            try {
                decision = await confirmUnsavedChanges({canSave: true});
            } finally {
                confirmingReference.current = false;
            }

            // If saving fails, the selector stays open and shows the error.
            if (decision === 'cancel' || (decision === 'save' && !await save())) {
                return;
            }
        }

        await closeModal(modal);
    };

    // The modal calls the decision of the latest render, which knows the current selection.
    useEffect(() => {
        onCloseRequestChange(() => {
            if (!editor.changed) {
                return true;
            }

            void close();
            return false;
        });
    });

    return (
        <SelectorPanel
            editor={editor}
            locked={saving}
            onClose={() => {
                void close();
            }}
            actions={(
                <SaveActions
                    saving={saving}
                    changed={editor.changed}
                    cancelButton={(
                        <StringButton
                            variant='secondary'
                            identifier='cancel'
                            component='core'
                            disabled={saving}
                            onClick={() => {
                                void close();
                            }}
                        />
                    )}
                    onSave={() => {
                        void save().then(async saved => {
                            if (saved) {
                                await closeModal(modal);
                            }

                            return saved;
                        });
                    }}
                />
            )}
        />
    );
}

/**
 * Render the selector once the language strings are preloaded.
 *
 * @param props Component props.
 * @returns Selector UI.
 */
function ModalContent(props: ModalSelectorProps) {
    return (
        <StringsProvider>
            <ModalSelector {...props} />
        </StringsProvider>
    );
}

/**
 * Open the source selector of a context in a modal.
 *
 * @param contextId The context the sources are selected for.
 * @param options How a newly selected source is used.
 * @returns Resolves when the modal is closed, the selection may have been saved meanwhile.
 */
export const openSourceSelectorModal = async (
    contextId: number,
    {defaultMode = 'search'}: SourceSelectorModalOptions = {},
): Promise<void> => {
    /** Decides whether the modal may close; until the content is rendered it may. */
    let decideClose = () => true;
    const title = await pluginString('selector_title');

    return new Promise<void>(resolve => {
        void openReactModal(
            {
                title,
                // The content renders its own title and buttons.
                frameless: true,
                onCloseRequest: () => decideClose(),
                onHidden() {
                    resolve();
                },
            },
            ModalContent,
            modal => ({
                contextId,
                defaultMode,
                modal,
                onCloseRequestChange(decide: () => boolean) {
                    decideClose = decide;
                },
            }),
        );
    });
};
