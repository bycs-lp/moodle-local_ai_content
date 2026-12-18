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
 * REST calls reading and storing the source selection of a context.
 *
 * Callers keeping the selection state use the data manager local_ai_content/sourceSelector/dataManager.
 *
 * @module     local_ai_content/api/selection
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {request, requestAllItems, send} from './client';
import type {
    Collection,
    ContextSourceSelection,
    ImportableCourse,
    ImportableSources,
    SelectableDocument,
    SelectedSource,
    SourceOption,
} from './types';

/**
 * Load a document selectable in a context with its text, for its preview.
 *
 * @param contextId Id of the context the selection belongs to.
 * @param sourceId Id of the document source to preview.
 * @returns The document with its description, text and file.
 */
export const getSelectableDocument = async (contextId: number, sourceId: number): Promise<SelectableDocument> =>
    request('GET', `contexts/${contextId}/selectable-documents/${sourceId}`);

/**
 * Load the selectable sources and the selection of a context.
 *
 * @param contextId Id of the context the selection belongs to.
 * @returns The source selection of the context.
 */
export const getSourceSelection = async (contextId: number): Promise<ContextSourceSelection> =>
    request('GET', `contexts/${contextId}/source-selection`);

/**
 * Store the selection of a context.
 *
 * @param contextId Id of the context the selection belongs to.
 * @param selectedSources The sources to select with their mode.
 */
export const saveSourceSelection = async (contextId: number, selectedSources: SelectedSource[]): Promise<void> => {
    // The data manager already holds the selection, so the stored selection in the response is not needed.
    await send('PUT', `contexts/${contextId}/source-selection`, {body: {selectedSources}});
};

/**
 * Search the courses the sources of which can be added to the selection of a context.
 *
 * @param contextId Id of the context the selection belongs to.
 * @param search The search term, empty for all courses.
 * @param pageSize The number of courses returned at most.
 * @returns The courses of the first page, sorted by name, and the pagination of all matching courses.
 */
export const getImportableCourses = async (
    contextId: number,
    search: string,
    pageSize: number,
): Promise<Collection<ImportableCourse>> =>
    request('GET', `contexts/${contextId}/importable-courses`, {
        params: {search, pagesize: String(pageSize), sort: 'fullname'},
    });

/**
 * Load the sources of another course that can be added to the selection of a context.
 *
 * @param contextId Id of the context the selection belongs to.
 * @param sourceCourseId The course to add sources from.
 * @returns The selectable activities and documents of the course.
 */
export const getImportableSources = async (contextId: number, sourceCourseId: number): Promise<ImportableSources> => {
    // Without sort order the activities come first in course order, followed by the documents sorted by name.
    const sources = await requestAllItems<SourceOption>(`contexts/${contextId}/importable-sources`, {
        sourcecourseid: String(sourceCourseId),
    });
    return {
        courseActivities: sources.filter(source => source.sourceType === 'module'),
        courseDocuments: sources.filter(source => source.sourceType !== 'module'),
    };
};
