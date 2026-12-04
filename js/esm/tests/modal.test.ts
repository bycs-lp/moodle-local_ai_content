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
 * Jest tests for the modal helpers of local_ai_content.
 *
 * @module     local_ai_content/tests/modal
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {escapeHtml} from '../src/modal';

describe('escapeHtml', () => {
    it('escapes markup so that it is shown as text', () => {
        expect(escapeHtml('Preview of <img src=x onerror=alert(1)> & more')).toBe(
            'Preview of &lt;img src=x onerror=alert(1)&gt; &amp; more',
        );
    });

    it('keeps plain text unchanged', () => {
        expect(escapeHtml('Photosynthesis "basics"')).toBe('Photosynthesis "basics"');
    });
});

