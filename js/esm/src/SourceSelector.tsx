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
    useEffect,
    useRef,
    useState,
} from 'react';
import {createPortal} from 'react-dom';
import {Button} from '@moodlehq/design-system';
import type {SelectionMode} from './api/types';
import {ImportFlow} from './sourceSelector/ImportFlow';
import {MainView} from './sourceSelector/MainView';
import {useSelection} from './sourceSelector/useSelection';
import {escapeHtml, type MoodleModal} from './modal';
import {COMPONENT, pluginString, StringsProvider} from './strings';
import {useModal} from './useModal';
import {requireAsync} from '@moodle/lms/core/amd';
import Pending from '@moodle/lms/core/pending';
import MoodleString from '@moodle/lms/core/String';

/** The parts of the AMD module core/notification used here, see modal.ts for why AMD modules are typed locally. */
type NotificationModule = {
    deleteCancel: (
        title: string,
        question: string,
        deleteLabel: string,
        deleteCallback: () => void,
        cancelCallback: () => void,
    ) => Promise<MoodleModal>;
};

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
    const [view, setView] = useState<'main' | 'import'>('main');
    /** The filter of the main view, empty for all sources; kept while sources of another course are added. */
    const [filter, setFilter] = useState<string>('');
    /**
     * Decides whether the modal may close with its close button, the Escape key or a click outside of it; the modal is
     * created once, but the decision needs the current selection.
     */
    const closeRequestReference = useRef<() => boolean>(() => true);
    /** Whether the confirmation discarding the changes is shown. */
    const confirmingReference = useRef<boolean>(false);

    // Chat requests use the selected sources, so warn if at least one of them is answered from outdated content.
    const hasOutdatedSelection = state.listedSources.some(source => source.outdated && state.selection.has(source.id));
    const launcherTitle = hasOutdatedSelection
        ? `${use(pluginString('selector_launcher'))} – ${use(pluginString('selectedsourcesoutdated'))}`
        : use(pluginString('selector_launcher'));

    const openSelectorModal = async () => {
        if (modal.isOpen()) {
            return;
        }

        // Sources may have finished indexing meanwhile, so refresh the list unless a save is still in progress.
        state.refresh();
        await modal.open({
            title: await pluginString('selector_launcher'),
            // The content renders its own save and cancel buttons.
            ownButtons: true,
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

    const saveSelection = async () => {
        if (await state.save()) {
            await modal.close();
        }
    };

    /**
     * Ask whether to discard the changes of the selection.
     *
     * @returns Whether the user discards the changes; closing the confirmation keeps them.
     */
    const confirmDiscard = async (): Promise<boolean> => {
        const pending = new Pending('local_ai_content/SourceSelector:confirmdiscard');
        let decision: Promise<boolean>;
        try {
            const notification = await requireAsync<NotificationModule>('core/notification');
            const modalEvents = await requireAsync<{hidden: string}>('core/modal_events');
            const title = await pluginString('selector_discardchanges');
            // The question is rendered as HTML.
            const question = escapeHtml(await pluginString('selector_discardchanges_confirm'));
            const discardLabel = await pluginString('selector_discard');
            decision = new Promise<boolean>(resolve => {
                notification.deleteCancel(title, question, discardLabel, () => {
                    resolve(true);
                }, () => {
                    resolve(false);
                }).then(confirmation => {
                    // Closing the confirmation with its close button or the Escape key keeps the changes as well.
                    confirmation.getRoot().on(modalEvents.hidden, () => {
                        resolve(false);
                    });
                    return confirmation;
                }).catch(() => {
                    resolve(false);
                });
            });
        } finally {
            // Only the preparation is pending, not the decision of the user.
            pending.resolve();
        }

        return decision;
    };

    const cancelSelection = async () => {
        if (state.changed) {
            // The confirmation may already be shown, e.g. after a second click on the close button.
            if (confirmingReference.current) {
                return;
            }

            confirmingReference.current = true;
            try {
                if (!await confirmDiscard()) {
                    return;
                }
            } finally {
                confirmingReference.current = false;
            }
        }

        await modal.close();
    };

    useEffect(() => {
        closeRequestReference.current = () => {
            if (!state.changed) {
                return true;
            }

            void cancelSelection();
            return false;
        };
    });

    const renderSelectorContent = () => {
        if (state.loading) {
            return <div className='text-muted'><MoodleString identifier='selector_loading' component={COMPONENT} /></div>;
        }

        if (view === 'import') {
            return (
                <ImportFlow
                    contextId={contextId}
                    state={state}
                    defaultMode={defaultMode}
                    onClose={() => {
                        setView('main');
                    }}
                />
            );
        }

        return (
            <MainView
                contextId={contextId}
                state={state}
                filter={filter}
                onFilterChange={setFilter}
                onAddSource={() => {
                    state.setError(null);
                    setView('import');
                }}
                onSave={() => {
                    void saveSelection();
                }}
                onClose={() => {
                    void cancelSelection();
                }}
            />
        );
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

            {isModalOpen && modal.bodyRoot && createPortal(renderSelectorContent(), modal.bodyRoot)}
        </>
    );
}

