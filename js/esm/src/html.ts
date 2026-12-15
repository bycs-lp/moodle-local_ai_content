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
 * Helpers for HTML passed to core modules.
 *
 * @module     local_ai_content/html
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/**
 * Escape plain text for core modals, notifications and toasts, which render their title and texts as HTML.
 *
 * @param text The plain text, e.g. a string containing the name of a source.
 * @returns The HTML representing the text.
 */
export const escapeHtml = (text: string): string => {
    const element = document.createElement('span');
    element.textContent = text;
    return element.innerHTML;
};
