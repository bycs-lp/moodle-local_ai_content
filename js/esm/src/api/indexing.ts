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

import {request} from './client';
import type {IndexedChunks, IndexState, IndexStates} from './types';

/**
 * Index sources with the embedding model of the current user; either all or none of them are queued.
 *
 * @param sourceIds The sources to index.
 * @returns The new index states of the sources.
 */
export const indexSources = async (sourceIds: number[]): Promise<IndexState[]> => {
    const response = await request<{items: IndexState[]}>('POST', 'source-indexes', {body: {sourceIds}});
    return response.items;
};

/**
 * Load the index states of the sources managed in a course.
 *
 * @param contextId The context of the course.
 * @returns The index states and the poll interval suggested by the server.
 */
export const getIndexStates = async (contextId: number): Promise<IndexStates> =>
    request('GET', `contexts/${contextId}/index-states`);

/**
 * Load one page of the chunks of a source as they are stored in the vector store.
 *
 * @param contextId The context of the course.
 * @param sourceId The id of the module or document source.
 * @param page The page, starting at 1.
 * @returns The chunks of the page and the pagination of all chunks.
 */
export const getIndexedChunks = async (contextId: number, sourceId: number, page: number): Promise<IndexedChunks> =>
    request('GET', `contexts/${contextId}/sources/${sourceId}/indexed-chunks`, {params: {page: String(page)}});
