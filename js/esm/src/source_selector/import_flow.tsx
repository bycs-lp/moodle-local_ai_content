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
 * Views of the source selector adding sources of another course: choose the course, then its sources.
 *
 * @module     local_ai_content/source_selector/import_flow
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {useState} from 'react';
import {getImportableSources} from '../api/selection';
import type {SelectionMode, SourceOption} from '../api/types';
import {isFiltering, NoFilterMatch, SourceFilter} from '../source_ui';
import {COMPONENT} from '../strings';
import {CourseAutocomplete, type SelectedCourse} from './course_autocomplete';
import {SelectorError, StringButton} from './common';
import {
    chooseMode,
    filterSources,
    type RowContext,
    type Selection,
} from './helpers';
import {SourceGroup} from './source_group';
import type {SelectionHandle} from './use_selection';
import MoodleString from '@moodle/lms/core/String';

/** The sources of the chosen course, staged until they are added. */
type ImportableState = {
    course: SelectedCourse;
    activities: SourceOption[];
    documents: SourceOption[];
};

/**
 * Render the views adding sources of another course to the selection.
 *
 * @param props The id of the context, its selection state, the mode of newly selected sources and the callback
 * returning to the main view.
 * @returns Import UI.
 */
export function ImportFlow({contextId, state, defaultMode, onClose}: {
    contextId: number;
    state: SelectionHandle;
    defaultMode: SelectionMode;
    onClose: () => void;
}) {
    const [selectedCourse, setSelectedCourse] = useState<SelectedCourse | null>(null);
    /** The sources of the chosen course, null while the course is chosen. */
    const [importable, setImportable] = useState<ImportableState | null>(null);
    const [staged, setStaged] = useState<Selection>(new Map());
    /** The filter of the sources of the chosen course, empty for all sources. */
    const [filter, setFilter] = useState<string>('');
    const [loading, setLoading] = useState<boolean>(false);
    const {saving, error} = state;

    const toggleStaged = (sources: SourceOption[], select: boolean) => {
        setStaged(previous => {
            const next = new Map(previous);
            for (const source of sources) {
                if (select) {
                    next.set(source.id, chooseMode(source, defaultMode));
                } else {
                    next.delete(source.id);
                }
            }

            return next;
        });
    };

    const loadImportableSources = async () => {
        if (selectedCourse === null) {
            return;
        }

        setLoading(true);
        state.setError(null);
        try {
            const item = await getImportableSources(contextId, selectedCourse.id);
            const existingExternalIds = new Set(state.externalSources.map(source => source.id));
            const activities = item.courseActivities.filter(source => !existingExternalIds.has(source.id));
            const documents = item.courseDocuments.filter(source => !existingExternalIds.has(source.id));
            const nextStaged: Selection = new Map();
            for (const source of [...activities, ...documents]) {
                const selectedMode = state.selection.get(source.id);
                if (selectedMode !== undefined) {
                    nextStaged.set(source.id, selectedMode);
                }
            }

            setImportable({course: selectedCourse, activities, documents});
            setStaged(nextStaged);
            // The filter field of the import view starts empty for every course.
            setFilter('');
        } catch {
            state.showError('selector_loadimportsourceserror');
        } finally {
            setLoading(false);
        }
    };

    if (importable === null) {
        return (
            <div className='local_ai_content-source-selector'>
                <div className='d-flex justify-content-between align-items-center mb-3'>
                    <h3 className='h6 mb-0'><MoodleString identifier='selector_choosecourse' component={COMPONENT} /></h3>
                    <StringButton
                        variant='ghost'
                        identifier='back'
                        component='core'
                        onClick={onClose}
                        disabled={loading || saving}
                    />
                </div>

                <CourseAutocomplete
                    contextId={contextId}
                    onChange={setSelectedCourse}
                />
                <StringButton
                    variant='primary'
                    identifier='selector_loadsources'
                    onClick={() => {
                        void loadImportableSources();
                    }}
                    disabled={selectedCourse === null || saving || loading}
                />
                {loading && <div className='text-muted small mt-2'><MoodleString identifier='loading' /></div>}

                <SelectorError error={error} />
            </div>
        );
    }

    const rowContext = (idPrefix: string): RowContext => ({
        idPrefix: `local_ai_content-source-selector-${contextId}-import-${idPrefix}`,
        selection: staged,
        readOnly: false,
        warnChars: 0,
        onToggle(source) {
            toggleStaged([source], !staged.has(source.id));
        },
        onToggleAll(sources) {
            toggleStaged(sources, sources.some(source => !staged.has(source.id)));
        },
    });

    return (
        <div className='local_ai_content-source-selector'>
            <div className='d-flex justify-content-between align-items-center mb-3'>
                <h3 className='h6 mb-0'>
                    <MoodleString identifier='selector_importtitle' component={COMPONENT} params={importable.course.name} />
                </h3>
                <StringButton
                    variant='ghost'
                    identifier='selector_changecourse'
                    onClick={() => {
                        // The search field starts empty again.
                        setSelectedCourse(null);
                        setImportable(null);
                    }}
                    disabled={loading || saving}
                />
            </div>

            <SourceFilter id={`local_ai_content-source-selector-${contextId}-import-filter`} onChange={setFilter} />
            {isFiltering(filter) && [
                filterSources(filter, importable.activities),
                filterSources(filter, importable.documents),
            ].every(result => result.visible.length === 0) && <NoFilterMatch />}
            <SourceGroup
                titleIdentifier='selector_courseactivities'
                emptyIdentifier='selector_nocourseactivities'
                sources={importable.activities}
                filter={filter}
                context={rowContext('activities')}
            />
            <SourceGroup
                titleIdentifier='selector_coursedocuments'
                emptyIdentifier='selector_nocoursedocuments'
                sources={importable.documents}
                filter={filter}
                context={rowContext('documents')}
            />

            <div className='d-flex gap-2 mt-3'>
                <StringButton
                    variant='secondary'
                    identifier='cancel'
                    component='core'
                    onClick={onClose}
                    disabled={saving}
                />
                <StringButton
                    variant='primary'
                    identifier='add'
                    component='core'
                    onClick={() => {
                        onClose();
                        state.addExternal([...importable.activities, ...importable.documents], staged);
                    }}
                    disabled={saving || staged.size === 0}
                />
            </div>

            <SelectorError error={error} />
        </div>
    );
}
