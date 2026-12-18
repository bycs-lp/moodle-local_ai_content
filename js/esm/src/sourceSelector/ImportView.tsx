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
 * View of the source selector adding sources of another course: the course search with the sources of the chosen course
 * below.
 *
 * @module     local_ai_content/sourceSelector/ImportView
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {useRef, useState} from 'react';
import {getImportableSources} from '../api/selection';
import type {SourceOption} from '../api/types';
import {NoFilterMatch, SourceFilter} from '../SourceUi';
import {COMPONENT} from '../strings';
import {CourseAutocomplete, type SelectedCourse} from './CourseAutocomplete';
import {SelectorError, StringButton} from './Common';
import {
    hasNoFilterMatch,
    type RowContext,
    type Selection,
    selectorElementId,
    setSelected,
    toggleAllSelected,
} from './helpers';
import {BackButton, PanelFrame} from './PanelFrame';
import {SourceGroup} from './SourceGroup';
import type {SelectionEditor} from './useSelectionEditor';
import MoodleString from '@moodle/lms/core/String';

/** The sources of the chosen course, staged until they are added. */
type ImportableState = {
    course: SelectedCourse;
    activities: SourceOption[];
    documents: SourceOption[];
};

/**
 * Render the view adding sources of another course to the selection. Choosing a course in the search field loads its
 * sources below it; choosing another course replaces them.
 *
 * @param props The selection editor, whether editing is locked (e.g. while saving), the prefix of the element ids and the
 * callback returning to the selectable sources.
 * @returns Import UI.
 */
export function ImportView({editor, locked, idPrefix, onBack}: {
    editor: SelectionEditor;
    locked: boolean;
    idPrefix: string;
    onBack: () => void;
}) {
    /** The sources of the chosen course, null while no course is chosen or its sources are loading. */
    const [importable, setImportable] = useState<ImportableState | null>(null);
    const [staged, setStaged] = useState<Selection>(new Map());
    /** The filter of the sources of the chosen course, empty for all sources. */
    const [filter, setFilter] = useState<string>('');
    const [loading, setLoading] = useState<boolean>(false);
    /** Counts the loads, so only the sources of the course chosen last are shown if the course is changed quickly. */
    const loadCounterReference = useRef<number>(0);
    const {contextId, error} = editor;

    const loadImportableSources = async (course: SelectedCourse | null) => {
        const load = ++loadCounterReference.current;
        setImportable(null);
        setStaged(new Map());
        // The filter field starts empty for every course.
        setFilter('');
        editor.setError(null);
        setLoading(course !== null);
        if (course === null) {
            return;
        }

        try {
            const item = await getImportableSources(contextId, course.id);
            if (load !== loadCounterReference.current) {
                return;
            }

            const existingExternalIds = new Set(editor.externalSources.map(source => source.id));
            const activities = item.courseActivities.filter(source => !existingExternalIds.has(source.id));
            const documents = item.courseDocuments.filter(source => !existingExternalIds.has(source.id));
            // Sources of the course which are already selected start staged with their mode.
            setImportable({course, activities, documents});
            setStaged(new Map([...activities, ...documents]
                .filter(source => editor.selection.has(source.id))
                .map(source => [source.id, editor.selection.get(source.id)!])));
        } catch {
            if (load === loadCounterReference.current) {
                editor.showError('selector_loadimportsourceserror');
            }
        } finally {
            if (load === loadCounterReference.current) {
                setLoading(false);
            }
        }
    };

    const rowContext = (listName: string): RowContext => ({
        idPrefix: selectorElementId(idPrefix, `import-${listName}`),
        selection: staged,
        readOnly: false,
        warnChars: 0,
        onToggle(source) {
            setStaged(previous => setSelected(previous, [source], !previous.has(source.id), editor.chooseMode));
        },
        onToggleAll(sources) {
            setStaged(previous => toggleAllSelected(previous, sources, editor.chooseMode));
        },
    });

    return (
        <PanelFrame
            title={<MoodleString identifier='selector_choosecourse' component={COMPONENT} />}
            navigation={<BackButton onClick={onBack} disabled={locked} />}
            footer={(
                <>
                    <StringButton
                        variant='secondary'
                        identifier='cancel'
                        component='core'
                        onClick={onBack}
                        disabled={locked}
                    />
                    <StringButton
                        variant='primary'
                        identifier='add'
                        component='core'
                        onClick={() => {
                            if (importable === null) {
                                return;
                            }

                            onBack();
                            editor.addExternal([...importable.activities, ...importable.documents], staged);
                        }}
                        disabled={locked || importable === null || staged.size === 0}
                    />
                </>
            )}
        >
            <CourseAutocomplete
                contextId={contextId}
                onChange={course => {
                    void loadImportableSources(course);
                }}
            />
            {loading && <div className='text-muted small'><MoodleString identifier='loading' /></div>}
            {importable !== null && (
                <>
                    <SourceFilter
                        // A new filter field for every course, as the filter starts empty.
                        key={importable.course.id}
                        id={selectorElementId(idPrefix, 'import-filter')}
                        onChange={setFilter}
                    />
                    {hasNoFilterMatch(filter, [{sources: importable.activities}, {sources: importable.documents}])
                        && <NoFilterMatch />}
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
                </>
            )}

            <SelectorError error={error} />
        </PanelFrame>
    );
}
