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
import Fetch from '@moodle/lms/core/fetch';

/** A request answered with an error status. */
export class ApiError extends Error {
    /**
     * Create the error.
     *
     * @param status The HTTP status of the response.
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
        // Error responses of the router follow RFC 9457 and carry the message in "detail".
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
 * Send a request to the REST API of the plugin without reading the response body.
 *
 * Used for responses without content and for responses the caller does not need.
 *
 * @param method The HTTP method.
 * @param path The path below the API base of the plugin.
 * @param options The query-string parameters and the body.
 * @returns The response.
 * @throws ApiError If the server answers with an error status.
 */
export const send = async (method: string, path: string, {params, body}: RequestOptions = {}): Promise<Response> => {
    try {
        return await Fetch.request(COMPONENT, path, {method, params, body});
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
