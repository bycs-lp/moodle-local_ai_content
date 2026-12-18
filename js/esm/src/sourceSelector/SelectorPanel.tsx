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
 * The views of the source selector, independent of where it is shown and how the selection is saved.
 *
 * @module     local_ai_content/sourceSelector/SelectorPanel
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {
    type ReactNode,
    use,
    useId,
    useState,
} from 'react';
import {CloseButton} from '@moodlehq/design-system';
import type {SourceOption} from '../api/types';
import {COMPONENT} from '../strings';
import {StringButton} from './Common';
import {ImportView} from './ImportView';
import {MainView} from './MainView';
import {ManageView} from './ManageView';
import {BackButton, PanelFrame, PanelFrameContext} from './PanelFrame';
import {useDocumentPreview} from './useDocumentPreview';
import type {SelectionEditor} from './useSelectionEditor';
import MoodleString from '@moodle/lms/core/String';
import {getString} from '@moodle/lms/core/stringUtils';

/** The views of the selector: the selectable sources, adding sources of another course and the source management. */
type SelectorView = 'main' | 'import' | 'manage';

/**
 * Render the source selector with its title bar: the selectable sources, adding sources of another course and the source
 * management. Every view has a navigation button in the title bar: the selectable sources the one opening the source
 * management, the other views the one returning.
 *
 * The panel edits the selection of the editor only. The variant using it (modal, page or form element) decides how the
 * selection is saved and passes its buttons as actions.
 *
 * @param props The selection editor, whether editing is locked (e.g. while saving), the buttons of the selectable sources
 * shown to users who may change the selection, and the callback closing the selector (undefined if it cannot be closed).
 * @returns Selector UI.
 */
export function SelectorPanel({editor, locked = false, actions, onClose}: {
    editor: SelectionEditor;
    locked?: boolean;
    actions?: ReactNode;
    onClose?: () => void;
}) {
    const [view, setView] = useState<SelectorView>('main');
    /** Whether the user has switched the view, so the new view gets the focus. */
    const [navigated, setNavigated] = useState<boolean>(false);
    /** The filter of the main view, empty for all sources; kept while another view is shown. */
    const [filter, setFilter] = useState<string>('');
    /** Prefix of the element ids, unique per selector on the page. */
    const idPrefix = useId();
    const closeLabel = use(getString('closebuttontitle', 'core'));
    const {loading, sources} = editor;
    const documentPreview = useDocumentPreview(editor.contextId);
    const previewDocument = (source: SourceOption) => {
        documentPreview.open(source.id, source.name);
    };

    const changeView = (next: SelectorView) => {
        if (view === 'manage') {
            // Sources may have been made available to AI or no longer be available.
            editor.refresh();
        }

        setNavigated(true);
        setView(next);
    };

    const renderView = () => {
        if (!loading && view === 'import') {
            return (
                <ImportView
                    editor={editor}
                    locked={locked}
                    idPrefix={idPrefix}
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
                    <ManageView contextId={editor.contextId} />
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
                // Users who may not change the selection only see the sources.
                footer={!loading && sources.canSelect ? actions : undefined}
            >
                {loading
                    ? <div className='text-muted'><MoodleString identifier='selector_loading' component={COMPONENT} /></div>
                    : (
                        <MainView
                            editor={editor}
                            locked={locked}
                            idPrefix={idPrefix}
                            filter={filter}
                            onFilterChange={setFilter}
                            onAddSource={() => {
                                editor.setError(null);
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
