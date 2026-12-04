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
 * REST calls indexing sources and reading their index.
 *
 * @module     local_ai_content/api/indexing
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {request, requestAllItems} from './client';
import type {Collection, IndexedChunk, IndexState} from './types';

/**
 * Index sources with the embedding model of the current user; either all or none of them are queued.
 *
 * @param contextId The context of the course.
 * @param sourceIds The sources to index.
 * @returns The new index states of the sources.
 */
export const indexSources = async (contextId: number, sourceIds: number[]): Promise<IndexState[]> => {
    const response = await request<{indexStates: IndexState[]}>('POST', `contexts/${contextId}/index-states`, {
        body: {sourceIds},
    });
    return response.indexStates;
};

/**
 * Load the index states of all shared sources managed in a course.
 *
 * @param contextId The context of the course.
 * @returns The states of the sources of all pages.
 */
export const getIndexStates = async (contextId: number): Promise<IndexState[]> =>
    requestAllItems(`contexts/${contextId}/index-states`);

/**
 * Load one page of the chunks of a source as they are stored in the vector store.
 *
 * @param contextId The context of the course.
 * @param sourceId The id of the module or document source.
 * @param page The page, starting at 1.
 * @returns The chunks of the page in content order and the pagination of all chunks.
 */
export const getIndexedChunks = async (contextId: number, sourceId: number, page: number): Promise<Collection<IndexedChunk>> =>
    request('GET', `contexts/${contextId}/sources/${sourceId}/indexed-chunks`, {params: {page: String(page)}});
