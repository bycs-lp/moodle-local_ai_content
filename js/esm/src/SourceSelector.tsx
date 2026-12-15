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
 * React component for selecting sources for a given context.
 *
 * Every source is selected with a checkbox; for a selected source a switch decides whether the AI reads its complete
 * content ("full") or looks up the passages relevant for a question ("search").
 *
 * @module     local_ai_content/SourceSelector
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {
    use,
    useRef,
    useState,
} from 'react';
import {createPortal} from 'react-dom';
import {Button} from '@moodlehq/design-system';
import type {SelectionMode} from './api/types';
import {confirmUnsavedChanges, type UnsavedChangesDecision} from './sourceSelector/confirmUnsavedChanges';
import {SelectorPanel} from './sourceSelector/SelectorPanel';
import {useSelection} from './sourceSelector/useSelection';
import {pluginString, StringsProvider} from './strings';
import {useModal} from './useModal';

/** Component props passed from the Mustache template via data-react-props. */
type Props = {
    /** The Moodle context ID for which source selection is managed. */
    contextId: number;
    /** How a newly selected source is used, if the source supports it. */
    defaultMode?: SelectionMode;
};

/**
 * Context source selector component.
 *
 * Renders the launch button and a modal listing the selectable sources of the given context. The selection is saved
 * via the REST API when the user saves the changes.
 *
 * @param props Component props.
 * @returns The rendered component.
 */
export default function SourceSelector(props: Props) {
    return (
        <StringsProvider>
            <SourceSelectorContent {...props} />
        </StringsProvider>
    );
}

/**
 * Render the source selector once the language strings are preloaded.
 *
 * @param props Component props.
 * @returns The rendered component.
 */
function SourceSelectorContent({contextId, defaultMode = 'search'}: Props) {
    const state = useSelection(contextId, defaultMode);
    const modal = useModal();
    const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
    /** Whether the confirmation asking about the unsaved changes is shown. */
    const confirmingReference = useRef<boolean>(false);

    // Users who may not change the selection only view the sources, so they get neither the selecting title nor the
    // warning about outdated sources, which only users managing the sources can fix.
    const canSelect = state.loading || state.sources.canSelect;
    const launcherLabel = use(pluginString(canSelect ? 'selector_launcher' : 'selector_title_readonly'));
    // Chat requests use the selected sources, so warn if at least one of them is answered from outdated content.
    const hasOutdatedSelection = canSelect
        && state.listedSources.some(source => source.outdated && state.selection.has(source.id));
    const launcherTitle = hasOutdatedSelection
        ? `${launcherLabel} – ${use(pluginString('selectedsourcesoutdated'))}`
        : launcherLabel;

    const closeSelector = async () => {
        if (state.changed) {
            // The confirmation may already be shown, e.g. after a second click on the close button.
            if (confirmingReference.current) {
                return;
            }

            confirmingReference.current = true;
            let decision: UnsavedChangesDecision;
            try {
                decision = await confirmUnsavedChanges({canSave: true});
            } finally {
                confirmingReference.current = false;
            }

            if (decision === 'cancel') {
                return;
            }

            // If saving fails, the selector stays open and shows the error.
            if (decision === 'save' && !await state.save()) {
                return;
            }
        }

        await modal.close();
    };

    /**
     * Decides whether the modal may close with its close button or the Escape key. The modal is created once, so it calls
     * the decision of the latest render, which knows the current selection.
     */
    const closeRequestReference = useRef<() => boolean>(() => true);
    closeRequestReference.current = () => {
        if (!state.changed) {
            return true;
        }

        void closeSelector();
        return false;
    };

    const openSelectorModal = async () => {
        if (modal.isOpen()) {
            return;
        }

        // Sources may have finished indexing meanwhile, so refresh the list unless a save is still in progress.
        state.refresh();
        await modal.open({
            title: await pluginString('selector_title'),
            // The content renders its own title and buttons.
            frameless: true,
            onCloseRequest() {
                return closeRequestReference.current();
            },
            onShown() {
                setIsModalOpen(true);
            },
            onHidden() {
                setIsModalOpen(false);
                // Closing without saving discards the changes.
                state.reset();
            },
        });
    };

    const close = () => {
        void closeSelector();
    };

    return (
        <>
            {/* Sized like the other icon buttons of the chat header. */}
            <Button
                variant='ghost'
                className='btn-icon icon-no-margin p-0 local_ai_content-source-selector-launcher'
                title={launcherTitle}
                aria-label={launcherTitle}
                startIcon={<i className='fa fa-paperclip' aria-hidden='true' />}
                endIcon={hasOutdatedSelection
                    ? <i className='fa fa-exclamation-triangle local_ai_content-source-selector-outdated' aria-hidden='true' />
                    : undefined}
                onClick={() => {
                    void openSelectorModal();
                }}
            />

            {isModalOpen && modal.bodyRoot && createPortal(
                <SelectorPanel
                    state={state}
                    onClose={close}
                    cancelAction={{
                        identifier: 'cancel',
                        component: 'core',
                        requiresChanges: false,
                        onClick: close,
                    }}
                    onSaved={() => {
                        void modal.close();
                    }}
                />,
                modal.bodyRoot,
            )}
        </>
    );
}
