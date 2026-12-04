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
 * @module     local_ai_content/source_selector
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {use, useState} from 'react';
import {createPortal} from 'react-dom';
import {Button} from '@moodlehq/design-system';
import type {SelectionMode} from './api/types';
import {ImportFlow} from './source_selector/import_flow';
import {MainView} from './source_selector/main_view';
import {useSelection} from './source_selector/use_selection';
import {COMPONENT, pluginString, StringsProvider} from './strings';
import {useModal} from './use_modal';
import MoodleString from '@moodle/lms/core/String';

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
 * via the REST API on every change.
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
            onShown() {
                setIsModalOpen(true);
            },
            onHidden() {
                setIsModalOpen(false);
            },
        });
    };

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

