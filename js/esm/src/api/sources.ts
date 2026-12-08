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
 * REST calls managing the sources of a course.
 *
 * @module     local_ai_content/api/sources
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {request, send} from './client';
import type {DocumentInput, SourceOverview} from './types';

/**
 * Load the source overview of a course.
 *
 * @param contextId The context of the course.
 * @returns The activities, documents and indexing availability of the course.
 */
export const getSourceOverview = async (contextId: number): Promise<SourceOverview> =>
    request('GET', `contexts/${contextId}/source-overview`);

/**
 * Share activities and documents with AI or stop sharing them; either all or none of them are changed.
 *
 * @param contextId The context of the course.
 * @param cmIds The ids of the course modules.
 * @param documentIds The ids of the document sources.
 * @param enabled Whether the sources are shared.
 * @returns The source overview after the change.
 */
export const setSharing = async (
    contextId: number,
    cmIds: number[],
    documentIds: number[],
    enabled: boolean,
): Promise<SourceOverview> => request('PATCH', `contexts/${contextId}/source-overview`, {
    body: {
        modules: cmIds.map(cmId => ({cmId, enabled})),
        documents: documentIds.map(id => ({id, enabled})),
    },
});

/**
 * Create a document source.
 *
 * @param contextId The context of the course.
 * @param scope Whether the document belongs to the course or is global.
 * @param fields The name, description and content or file of the document.
 */
export const createDocument = async (contextId: number, scope: 'course' | 'global', fields: DocumentInput): Promise<void> => {
    // The caller reloads the source overview, so the created document in the response is not needed.
    await send('POST', `contexts/${contextId}/sources`, {body: {scope, ...fields}});
};

/**
 * Update a document source.
 *
 * @param contextId The context of the course.
 * @param sourceId The document source to update.
 * @param fields The new name, description and content or file of the document.
 */
export const updateDocument = async (contextId: number, sourceId: number, fields: DocumentInput): Promise<void> => {
    // The caller reloads the source overview, so the updated document in the response is not needed.
    await send('PATCH', `contexts/${contextId}/sources/${sourceId}`, {body: fields});
};

/**
 * Delete a document source.
 *
 * @param contextId The context of the course.
 * @param sourceId The document source to delete.
 */
export const deleteDocument = async (contextId: number, sourceId: number): Promise<void> => {
    // The response has no content.
    await send('DELETE', `contexts/${contextId}/sources/${sourceId}`);
};

