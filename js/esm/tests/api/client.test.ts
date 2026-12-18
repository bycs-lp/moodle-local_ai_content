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
 * Jest tests for the REST client of local_ai_content.
 *
 * @module     local_ai_content/tests/api/client
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {ApiError, request, send} from '../../src/api/client';

// Jsdom does not provide Response, so supply a minimal one.
class MockResponse {
    readonly ok: boolean;

    constructor(private readonly body: string, readonly status = 200, readonly statusText = 'OK') {
        this.ok = status >= 200 && status < 300;
    }

    async json(): Promise<unknown> {
        return JSON.parse(this.body);
    }
}
(globalThis as unknown as {Response: typeof MockResponse}).Response = MockResponse;

const mockRequest = jest.fn();
jest.mock('@moodle/lms/core/fetch', () => ({
    __esModule: true,
    'default': {request: (...args: unknown[]) => mockRequest(...args)},
}));
jest.mock('../../src/strings', () => ({COMPONENT: 'local_ai_content'}));

describe('api/client', () => {
    it('sends the request to the plugin and returns the decoded response', async () => {
        mockRequest.mockResolvedValue(new MockResponse('{"items":[1]}'));

        const result = await request('PATCH', 'contexts/5/sources', {params: {page: '2'}, body: {enabled: true}});

        expect(result).toEqual({items: [1]});
        expect(mockRequest).toHaveBeenCalledWith('local_ai_content', 'contexts/5/sources', {
            method: 'PATCH',
            params: {page: '2'},
            body: {enabled: true},
        });
    });

    // Core/fetch of Moodle 6.0+ rejects with the response on an error status.
    it('rejects with the message of the server on an error status', async () => {
        mockRequest.mockRejectedValue(new MockResponse('{"detail":"Source not found."}', 404, 'Not Found'));

        const error = await request('GET', 'contexts/5/sources').catch((caught: unknown) => caught);

        expect(error).toBeInstanceOf(ApiError);
        expect(error).toMatchObject({status: 404, message: 'Source not found.'});
    });

    it('rejects with the status text if the error response has no message', async () => {
        mockRequest.mockRejectedValue(new MockResponse('<html>Bad gateway</html>', 502, 'Bad Gateway'));

        await expect(send('DELETE', 'contexts/5/document-sources/3')).rejects.toMatchObject({
            status: 502,
            message: 'Bad Gateway',
        });
    });

    // Core/fetch of Moodle 5.3 rejects with the status text only. Remove this test case together with
    // fromMoodle53Rejection() once Moodle 5.3 is no longer supported.
    it('rejects with an ApiError carrying the status text if core/fetch rejects with it', async () => {
        mockRequest.mockRejectedValue('Not Found');

        const error = await send('GET', 'contexts/5/sources').catch((caught: unknown) => caught);

        expect(error).toBeInstanceOf(ApiError);
        expect(error).toMatchObject({status: 0, message: 'Not Found'});
    });

    it('passes other failures on unchanged', async () => {
        const failure = new TypeError('Failed to fetch');
        mockRequest.mockRejectedValue(failure);

        await expect(send('GET', 'contexts/5/sources')).rejects.toBe(failure);
    });
});
