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
import {NoFilterMatch, SourceFilter} from '../SourceUi';
import {COMPONENT} from '../strings';
import {
    ModeHelp,
    SelectorError,
    StringButton,
    TotalWarning,
} from './Common';
import {hasNoFilterMatch, type RowContext, selectorElementId} from './helpers';
import {SourceGroup} from './SourceGroup';
import {SourceView} from './SourceView';
import type {SelectionEditor} from './useSelectionEditor';
import MoodleString from '@moodle/lms/core/String';

/**
 * Render the hint that nothing can be selected yet, as only content made available to AI can be selected. Users who may
 * manage the sources of the course do so with the button in the title bar.
 *
 * @param props Whether any source can be selected and whether the user may manage the sources.
 * @returns Hint UI, nothing if there are sources.
 */
function NoSourcesHint({hasSources, canManageSources}: {hasSources: boolean; canManageSources: boolean}) {
    if (hasSources) {
        return null;
    }

    return (
        <div className='alert alert-info small py-2' role='status'>
            <MoodleString
                identifier={canManageSources ? 'selector_nosources_manage' : 'selector_nosources'}
                component={COMPONENT}
            />
        </div>
    );
}

/**
 * Render the selectable sources of the context grouped by their origin, or only the selected sources if the user may not
 * change the selection.
 *
 * @param props The selection editor, whether editing is locked (e.g. while saving), the prefix of the element ids, the
 * filter, the callback opening the view adding sources of another course and the callback opening the preview of a
 * document.
 * @returns Main UI.
 */
export function MainView({
    editor,
    locked,
    idPrefix,
    filter,
    onFilterChange,
    onAddSource,
    onPreviewDocument,
}: {
    editor: SelectionEditor;
    locked: boolean;
    idPrefix: string;
    filter: string;
    onFilterChange: (filter: string) => void;
    onAddSource: () => void;
    onPreviewDocument: (source: SourceOption) => void;
}) {
    const {sources, externalSources, listedSources, selection} = editor;
    const {canSelect, courseActivities, courseSections, courseDocuments, globalDocuments} = sources;

    if (!canSelect) {
        return (
            <SourceView
                sources={listedSources.filter(source => selection.has(source.id))}
                error={editor.error}
                onPreviewDocument={onPreviewDocument}
            />
        );
    }

    const hasOutdatedSources = listedSources.some(source => source.outdated);
    const fullLength = listedSources
        .filter(source => selection.get(source.id) === 'full')
        .reduce((sum, source) => sum + (source.contentLength ?? 0), 0);

    const rowContext = (listName: string, onRemove?: (source: SourceOption) => void): RowContext => ({
        idPrefix: selectorElementId(idPrefix, listName),
        selection,
        readOnly: locked,
        warnChars: sources.fullContentWarnChars,
        onToggle: editor.toggle,
        onModeChange: editor.changeMode,
        onRemove,
        onToggleAll: editor.toggleAll,
    });

    return (
        <div className='local_ai_content-source-selector'>
            <p className='mb-2'><MoodleString identifier='selector_intro' component={COMPONENT} /></p>
            <NoSourcesHint hasSources={listedSources.length > 0} canManageSources={sources.canManageSources} />
            <ModeHelp />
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
                id={selectorElementId(idPrefix, 'filter')}
                initialQuery={filter}
                onChange={onFilterChange}
            />
            {hasNoFilterMatch(filter, [
                {sources: courseActivities, sections: courseSections},
                {sources: courseDocuments},
                {sources: globalDocuments},
                {sources: externalSources},
            ]) && <NoFilterMatch />}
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
                context={rowContext('external', editor.removeExternal)}
                actions={(
                    <StringButton
                        variant='outline-secondary'
                        identifier='selector_addsource'
                        startIcon={<i className='icon fa fa-plus' aria-hidden='true' />}
                        onClick={onAddSource}
                        disabled={locked}
                    />
                )}
            />

            <SelectorError error={editor.error} />
        </div>
    );
}
