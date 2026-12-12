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
 * Main view of the source selector listing the selectable sources of the context.
 *
 * @module     local_ai_content/sourceSelector/MainView
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import type {SourceOption} from '../api/types';
import {isFiltering, NoFilterMatch, SourceFilter} from '../SourceUi';
import {COMPONENT} from '../strings';
import {
    ModeHelp,
    SelectorError,
    StringButton,
    TotalWarning,
} from './Common';
import {filterSources, type RowContext} from './helpers';
import {SourceGroup} from './SourceGroup';
import type {SelectionHandle} from './useSelection';
import MoodleString from '@moodle/lms/core/String';

/**
 * Render the selectable sources of the context grouped by their origin, with the buttons saving or discarding the
 * changes of the selection.
 *
 * @param props The id of the context, its selection state, the filter and the callbacks opening the import views,
 * saving the selection and closing the selector.
 * @returns Main UI.
 */
export function MainView({contextId, state, filter, onFilterChange, onAddSource, onSave, onClose}: {
    contextId: number;
    state: SelectionHandle;
    filter: string;
    onFilterChange: (filter: string) => void;
    onAddSource: () => void;
    onSave: () => void;
    /** Closes the selector; unsaved changes are discarded. */
    onClose: () => void;
}) {
    const {sources, externalSources, listedSources, selection, saving} = state;
    const {canSelect, courseActivities, courseSections, courseDocuments, globalDocuments} = sources;
    const hasOutdatedSources = listedSources.some(source => source.outdated);
    const fullLength = listedSources
        .filter(source => selection.get(source.id) === 'full')
        .reduce((sum, source) => sum + (source.contentLength ?? 0), 0);

    const rowContext = (idPrefix: string, onRemove?: (source: SourceOption) => void): RowContext => ({
        idPrefix: `local_ai_content-source-selector-${contextId}-${idPrefix}`,
        selection,
        // The edits are stored as they are when saving, so they are locked until the save has finished.
        readOnly: !canSelect || saving,
        warnChars: sources.fullContentWarnChars,
        onToggle: state.toggle,
        onModeChange: state.changeMode,
        onRemove,
        onToggleAll: state.toggleAll,
    });

    return (
        <div className='local_ai_content-source-selector'>
            <p className='mb-2'><MoodleString identifier='selector_intro' component={COMPONENT} /></p>
            <ModeHelp />
            {!canSelect && (
                <div className='alert alert-info small py-2' role='status'>
                    <MoodleString identifier='selector_readonly' component={COMPONENT} />
                </div>
            )}
            {hasOutdatedSources && (
                <div className='alert alert-warning small py-2' role='status'>
                    <i className='icon fa fa-exclamation-triangle me-1' aria-hidden='true' />
                    <MoodleString identifier='sourceoutdated_desc' component={COMPONENT} />
                </div>
            )}
            {sources.fullContentTotalWarnChars > 0 && fullLength > sources.fullContentTotalWarnChars && (
                <TotalWarning length={fullLength} />
            )}
            <SourceFilter
                id={`local_ai_content-source-selector-${contextId}-filter`}
                initialQuery={filter}
                onChange={onFilterChange}
            />
            {isFiltering(filter) && [
                filterSources(filter, courseActivities, courseSections),
                filterSources(filter, courseDocuments),
                filterSources(filter, globalDocuments),
                filterSources(filter, externalSources),
            ].every(result => result.visible.length === 0) && <NoFilterMatch />}
            <SourceGroup
                titleIdentifier='selector_courseactivities'
                emptyIdentifier='selector_nocourseactivities'
                sources={courseActivities}
                sections={courseSections}
                filter={filter}
                context={rowContext('activities')}
            />
            <SourceGroup
                titleIdentifier='selector_coursedocuments'
                emptyIdentifier='selector_nocoursedocuments'
                sources={courseDocuments}
                filter={filter}
                context={rowContext('documents')}
            />
            {sources.canUseGlobalSources && (
                <SourceGroup
                    titleIdentifier='selector_globaldocuments'
                    emptyIdentifier='selector_noglobaldocuments'
                    sources={globalDocuments}
                    filter={filter}
                    context={rowContext('global')}
                />
            )}
            <SourceGroup
                titleIdentifier='selector_externalsources'
                emptyIdentifier='selector_noexternalsources'
                sources={externalSources}
                filter={filter}
                context={rowContext('external', state.removeExternal)}
                actions={canSelect && (
                    <StringButton
                        variant='outline-secondary'
                        identifier='selector_addsource'
                        startIcon={<i className='icon fa fa-plus' aria-hidden='true' />}
                        onClick={onAddSource}
                        disabled={saving}
                    />
                )}
            />

            <SelectorError error={state.error} />
            {/* Kept visible at the bottom of the scrolling modal body, so the selection can be saved without scrolling. */}
            <div className={'local_ai_content-source-selector-actions bg-body border-top mt-3 pt-3 '
                + 'd-flex justify-content-end align-items-center gap-2'}>
                {saving && (
                    <span className='text-muted small me-auto' role='status'>
                        <MoodleString identifier='selector_saving' component={COMPONENT} />
                    </span>
                )}
                {canSelect && (
                    <>
                        <StringButton
                            variant='secondary'
                            identifier='cancel'
                            component='core'
                            onClick={onClose}
                            disabled={saving}
                        />
                        <StringButton
                            variant='primary'
                            identifier='savechanges'
                            component='core'
                            onClick={onSave}
                            disabled={saving || !state.changed}
                        />
                    </>
                )}
                {!canSelect && (
                    <StringButton variant='secondary' identifier='closebuttontitle' component='core' onClick={onClose} />
                )}
            </div>
        </div>
    );
}
