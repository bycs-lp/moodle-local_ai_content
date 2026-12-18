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
 * Sends the requests to the REST API of local_ai_content and maps failed responses to errors.
 *
 * @module     local_ai_content/api/client
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {COMPONENT} from '../strings';
import type {Collection} from './types';
import Fetch from '@moodle/lms/core/fetch';

/** A request answered with an error status. */
export class ApiError extends Error {
    /**
     * Create the error.
     *
     * @param status The HTTP status of the response, 0 if core/fetch of Moodle 5.3 did not pass it on.
     * @param message The error message of the server, the status text if there is none.
     */
    constructor(readonly status: number, message: string) {
        super(message);
        this.name = 'ApiError';
    }
}

/** The options of a request. */
type RequestOptions = {
    /** Query-string parameters. */
    params?: Record<string, string>;
    /** The data sent as JSON. */
    body?: Record<string, unknown>;
};

/**
 * Convert a failed response into an error.
 *
 * @param response The response with an error status.
 * @returns The error carrying the message of the server.
 */
const toApiError = async (response: Response): Promise<ApiError> => {
    try {
        // Error responses of the router carry the message in "detail" (RFC 9457).
        const problem = await response.json() as {detail?: string};
        if (problem.detail !== undefined && problem.detail !== '') {
            return new ApiError(response.status, problem.detail);
        }
    } catch {
        // Responses not created by Moodle (e.g. of a proxy) may have no JSON body.
    }

    return new ApiError(response.status, response.statusText);
};

/**
 * Turn the rejection of core/fetch of Moodle 5.3 into the error of Moodle 6.0+.
 *
 * Why this is needed: on an error status, core/fetch of Moodle 6.0+ rejects with the Response (MDL-89243), which send()
 * converts into an ApiError with the status and the message of the server. Core/fetch of Moodle 5.3 rejects with the
 * status text string only (response.statusText) and drops the response. Without this function the callers would get a plain
 * string instead of an ApiError on Moodle 5.3. The status and the message of the server cannot be recovered there, so the
 * error carries the status 0 and the status text as message (empty over HTTP/2, which has no status texts).
 *
 * To remove once Moodle 5.3 is no longer supported:
 * - this function and the ".catch(fromMoodle53Rejection)" in send(),
 * - the "0 if core/fetch of Moodle 5.3 ..." part of the status parameter of ApiError,
 * - the Moodle 5.3 test case in tests/api/client.test.ts.
 *
 * @param error The rejection of core/fetch.
 * @throws ApiError Instead of the status text; other rejections are passed on unchanged.
 */
const fromMoodle53Rejection = (error: unknown): never => {
    throw typeof error === 'string' ? new ApiError(0, error) : error;
};

/**
 * Send a request to the REST API of the plugin without reading the response body.
 *
 * Used for responses without content and for responses the caller does not need.
 *
 * @param method The HTTP method.
 * @param path The path below the API base of the plugin.
 * @param options The query-string parameters and the body.
 * @returns The response.
 * @throws ApiError If the server answers with an error status; other failures (e.g. network failures) are passed on.
 */
export const send = async (method: string, path: string, {params, body}: RequestOptions = {}): Promise<Response> => {
    try {
        // Moodle 5.3 only: remove the catch() once Moodle 5.3 is no longer supported, see fromMoodle53Rejection().
        return await Fetch.request(COMPONENT, path, {method, params, body}).catch(fromMoodle53Rejection);
    } catch (error) {
        // Fetch rejects with the response on error status; other errors (e.g. network failures) are passed on.
        throw error instanceof Response ? await toApiError(error) : error;
    }
};

/**
 * Send a request to the REST API of the plugin and return the decoded response.
 *
 * @param method The HTTP method.
 * @param path The path below the API base of the plugin.
 * @param options The query-string parameters and the body.
 * @returns The decoded response.
 * @throws ApiError If the server answers with an error status.
 */
export const request = async <T>(method: string, path: string, options: RequestOptions = {}): Promise<T> => {
    const response = await send(method, path, options);
    return response.json() as Promise<T>;
};

/** The number of items requested per page when loading all items of a collection. */
const ALL_ITEMS_PAGE_SIZE = 500;

/**
 * Load all items of a collection of the REST API of the plugin, page by page.
 *
 * @param path The path of the collection below the API base of the plugin.
 * @param params Further query-string parameters, e.g. filters.
 * @returns The items of all pages.
 * @throws ApiError If the server answers with an error status.
 */
export const requestAllItems = async <T>(path: string, params: Record<string, string> = {}): Promise<T[]> => {
    const items: T[] = [];
    for (let page = 1; ; page++) {
        // The pages are loaded one after another, so the requests must not run in parallel.
        // eslint-disable-next-line no-await-in-loop
        const collection = await request<Collection<T>>('GET', path, {
            params: {...params, page: String(page), pagesize: String(ALL_ITEMS_PAGE_SIZE)},
        });
        items.push(...collection.items);
        // Items deleted meanwhile may shorten the last pages, so an empty page ends the collection as well.
        if (collection.items.length === 0 || page * collection.pagination.pageSize >= collection.pagination.totalItems) {
            return items;
        }
    }
};
