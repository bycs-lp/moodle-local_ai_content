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
 * Ajax handler of core/form-autocomplete searching the courses to add sources from.
 *
 * Used through the AMD module local_ai_content/course_search, as core/form-autocomplete loads its ajax handler with
 * RequireJS. The select element carries the context id (data-contextid), whether all courses are searched
 * (data-searchall) and the minimum length of the search term in that case (data-minsearchlength).
 *
 * @module     local_ai_content/source_selector/course_search
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {COMPONENT} from '../strings';
import Fetch from '@moodle/lms/core/fetch';
import {getString} from '@moodle/lms/core/stringUtils';

/**
 * The number of courses shown at most, the maximum page size of the route. It deliberately exceeds the maximum page
 * size of 100 of the REST style guide, as users who teach or train are often enrolled in more than 100 courses and
 * still want to pick them from a list; with more matching courses the user has to refine the search.
 */
const MAX_RESULTS = 1000;

/** A course of the search result. */
type Course = {
    id: number;
    name: string;
    shortName: string;
};

/** Shape of the GET /contexts/{contextId}/source-selections/importable-courses response. */
type ImportableCoursesResponse = {
    items: Course[];
    pagination: {page: number; pageSize: number; totalItems: number};
};

/**
 * Search the courses matching the query.
 *
 * The callback gets the courses, or a notice shown instead of suggestions if there are no or too many matching courses,
 * the courses could not be loaded or the search term is too short to search all courses.
 *
 * @param selector The selector of the select element.
 * @param query The search term.
 * @param callback Receives the courses or a notice.
 */
export const transport = async (
    selector: string,
    query: string,
    callback: (results: Course[] | string) => void,
): Promise<void> => {
    const select = document.querySelector<HTMLSelectElement>(selector)!;
    const search = query.trim();
    const minLength = Number(select.dataset.minsearchlength);
    try {
        // Without a search term every course of the site would be checked.
        if (select.dataset.searchall === '1' && search.length < minLength) {
            callback(await getString('selector_coursesearch_minlength', COMPONENT, minLength));
            return;
        }

        const response = await Fetch.performGet(
            COMPONENT,
            `contexts/${select.dataset.contextid}/source-selections/importable-courses`,
            {params: {search, pagesize: String(MAX_RESULTS)}},
        );
        const data = await response.json() as ImportableCoursesResponse;
        if (data.pagination.totalItems > MAX_RESULTS) {
            callback(await getString('selector_coursesearch_toomany', COMPONENT, data.pagination.totalItems));
        } else if (data.items.length === 0 && search === '') {
            callback(await getString('selector_nocourses', COMPONENT));
        } else {
            callback(data.items);
        }
    } catch {
        callback(await getString('selector_loadcourseserror', COMPONENT));
    }
};

/**
 * Convert the courses into the options of the select element.
 *
 * @param selector The selector of the select element.
 * @param results The courses or a notice, see transport().
 * @returns The options or the notice.
 */
export const processResults = (
    selector: string,
    results: Course[] | string,
): Array<{value: number; label: string}> | string => {
    if (typeof results === 'string') {
        return results;
    }

    // The names are formatted by the server, so they are safe to be used as HTML label.
    return results.map(course => ({value: course.id, label: `${course.name} (${course.shortName})`}));
};
