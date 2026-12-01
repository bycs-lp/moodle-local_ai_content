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
 * AMD ajax handler of core/form-autocomplete searching the courses to add sources from.
 *
 * core/form-autocomplete loads its ajax handler with RequireJS, so this thin wrapper delegates to the ESM module
 * @moodle/lms/local_ai_content/source_selector/course_search.
 *
 * @module     local_ai_content/course_search
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import CourseSearch from 'core/esm!@moodle/lms/local_ai_content/source_selector/course_search';

/**
 * Search the courses matching the query.
 *
 * @param {string} selector The selector of the select element
 * @param {string} query The search term
 * @param {Function} callback Receives the courses or a notice
 * @returns {Promise<void>}
 */
export const transport = (selector, query, callback) => CourseSearch.transport(selector, query, callback);

/**
 * Convert the courses into the options of the select element.
 *
 * @param {string} selector The selector of the select element
 * @param {Array|string} results The courses or a notice
 * @returns {Array|string} The options or the notice
 */
export const processResults = (selector, results) => CourseSearch.processResults(selector, results);

