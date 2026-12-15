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
 * The views of the source selector, independent of whether it is shown in a modal or inline.
 *
 * @module     local_ai_content/sourceSelector/SelectorPanel
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {use, useState} from 'react';
import {CloseButton} from '@moodlehq/design-system';
import type {SourceOption} from '../api/types';
import {COMPONENT} from '../strings';
import {StringButton} from './Common';
import {ImportView} from './ImportView';
import {MainView} from './MainView';
import {ManageView} from './ManageView';
import {BackButton, PanelFrame, PanelFrameContext} from './PanelFrame';
import {useDocumentPreview} from './useDocumentPreview';
import type {SelectionHandle} from './useSelection';
import MoodleString from '@moodle/lms/core/String';
import {getString} from '@moodle/lms/core/stringUtils';

/** The views of the selector: the selectable sources, adding sources of another course and the source management. */
type SelectorView = 'main' | 'import' | 'manage';

/** The button next to the save button discarding the changes, which differs between the modal and the embedded selector. */
export type CancelAction = {
    identifier: string;
    component: string;
    /** Whether the button is only enabled if the selection has been changed. */
    requiresChanges: boolean;
    onClick: () => void;
};

/**
 * Render the buttons saving or discarding the changes of the selection.
 *
 * @param props The selection state, the discarding button and the callback saving.
 * @returns Actions UI.
 */
function SelectorActions({state, cancelAction, onSave}: {
    state: SelectionHandle;
    cancelAction: CancelAction;
    onSave: () => void;
}) {
    const {saving, changed} = state;

    return (
        <>
            {saving && (
                <span className='text-muted small me-auto' role='status'>
                    <MoodleString identifier='selector_saving' component={COMPONENT} />
                </span>
            )}
            <StringButton
                variant='secondary'
                identifier={cancelAction.identifier}
                component={cancelAction.component}
                onClick={cancelAction.onClick}
                disabled={saving || (cancelAction.requiresChanges && !changed)}
            />
            <StringButton
                variant='primary'
                identifier='savechanges'
                component='core'
                onClick={onSave}
                disabled={saving || !changed}
            />
        </>
    );
}

/**
 * Render the source selector with its title and buttons: the selectable sources, adding sources of another course and
 * the source management. Every view has a navigation button in the title bar: the selectable sources the one opening
 * the source management, the other views the one returning. Whether the selector is shown in a modal or embedded into a
 * page only decides about its close button and the button discarding the changes.
 *
 * @param props The selection state, the callback closing the selector (undefined if it cannot be closed, i.e. is embedded
 * into a page), the button discarding the changes and the callback called after saving.
 * @returns Selector UI.
 */
export function SelectorPanel({state, onClose, cancelAction, onSaved}: {
    state: SelectionHandle;
    onClose?: () => void;
    cancelAction: CancelAction;
    onSaved?: () => void;
}) {
    const [view, setView] = useState<SelectorView>('main');
    /** Whether the user has switched the view, so the new view gets the focus. */
    const [navigated, setNavigated] = useState<boolean>(false);
    /** The filter of the main view, empty for all sources; kept while another view is shown. */
    const [filter, setFilter] = useState<string>('');
    const closeLabel = use(getString('closebuttontitle', 'core'));
    const {loading, sources} = state;
    const documentPreview = useDocumentPreview(state.contextId);
    const previewDocument = (source: SourceOption) => {
        documentPreview.open(source.id, source.name);
    };

    const changeView = (next: SelectorView) => {
        if (view === 'manage') {
            // Sources may have been made available to AI or no longer be available.
            state.refresh();
        }

        setNavigated(true);
        setView(next);
    };

    const renderView = () => {
        if (!loading && view === 'import') {
            return (
                <ImportView
                    state={state}
                    onBack={() => {
                        changeView('main');
                    }}
                />
            );
        }

        if (!loading && view === 'manage') {
            return (
                <PanelFrame
                    // Every view has its own frame, so the frame of the new view gets the focus when the view is switched.
                    key='manage'
                    title={<MoodleString identifier='managesourcespage' component={COMPONENT} />}
                    navigation={(
                        <BackButton
                            onClick={() => {
                                changeView('main');
                            }}
                        />
                    )}
                >
                    <ManageView contextId={state.contextId} />
                </PanelFrame>
            );
        }

        const navigation = !loading && sources.canManageSources && (
            <StringButton
                variant='primary'
                identifier='selector_managesources'
                endIcon={<i className='icon fa fa-arrow-right' aria-hidden='true' />}
                onClick={() => {
                    changeView('manage');
                }}
            />
        );

        // Users who may not change the selection only see the sources, closing with the close button of the title bar.
        let footer;
        if (!loading && sources.canSelect) {
            footer = (
                <SelectorActions
                    state={state}
                    cancelAction={cancelAction}
                    onSave={() => {
                        void state.save().then(saved => {
                            if (saved) {
                                onSaved?.();
                            }

                            return saved;
                        });
                    }}
                />
            );
        }

        return (
            <PanelFrame
                key='main'
                title={(
                    <MoodleString
                        identifier={loading || sources.canSelect ? 'selector_title' : 'selector_title_readonly'}
                        component={COMPONENT}
                    />
                )}
                navigation={navigation}
                footer={footer}
            >
                {loading
                    ? <div className='text-muted'><MoodleString identifier='selector_loading' component={COMPONENT} /></div>
                    : (
                        <MainView
                            state={state}
                            filter={filter}
                            onFilterChange={setFilter}
                            onAddSource={() => {
                                state.setError(null);
                                changeView('import');
                            }}
                            onPreviewDocument={previewDocument}
                        />
                    )}
            </PanelFrame>
        );
    };

    return (
        <PanelFrameContext
            value={{
                closeButton: onClose !== undefined && <CloseButton aria-label={closeLabel} onClick={onClose} />,
                focusOnMount: navigated,
            }}
        >
            {renderView()}
            {documentPreview.portal}
        </PanelFrameContext>
    );
}
