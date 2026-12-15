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
 * Filtering of the listed sources by the text typed into the filter field.
 *
 * @module     local_ai_content/filter
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/**
 * Return whether a source matches the filter: every word of the filter must occur in one of the texts.
 *
 * @param query The filter as typed by the user.
 * @param texts The texts of the source, e.g. its name, type and course section.
 * @returns Whether the source is shown.
 */
export const matchesFilter = (query: string, ...texts: string[]): boolean => {
    const haystack = texts.join(' ').toLocaleLowerCase();
    return query.toLocaleLowerCase().split(/\s+/u).filter(word => word !== '')
        .every(word => haystack.includes(word));
};

/**
 * Return whether a filter is entered.
 *
 * @param query The filter as typed by the user.
 * @returns Whether the list is filtered.
 */
export const isFiltering = (query: string): boolean => query.trim() !== '';
