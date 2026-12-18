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
 * Jest tests for the selection helpers of the source selector.
 *
 * @module     local_ai_content/tests/sourceSelectorHelpers
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import type {SelectionMode, SourceOption} from '../src/api/types';
import {
    hasNoFilterMatch,
    type Selection,
    serializeSelection,
    setSelected,
    toggleAllSelected,
} from '../src/sourceSelector/helpers';

/**
 * Create a source with the properties used by the helpers.
 *
 * @param id The id of the source.
 * @param name The name of the source.
 * @returns The source.
 */
const source = (id: number, name: string): SourceOption => ({id, name, typeName: 'Page', modes: ['full', 'search']} as SourceOption);

/**
 * Return the mode a newly selected source gets in these tests.
 *
 * @returns Always "search".
 */
const modeOf = (): SelectionMode => 'search';

describe('setSelected', () => {
    it('selects new sources with their mode and keeps the mode of selected ones', () => {
        const selection: Selection = new Map([[1, 'full']]);
        expect(setSelected(selection, [source(1, 'a'), source(2, 'b')], true, modeOf))
            .toEqual(new Map([[1, 'full'], [2, 'search']]));
        // The given selection is not changed.
        expect(selection).toEqual(new Map([[1, 'full']]));
    });

    it('deselects sources', () => {
        expect(setSelected(new Map([[1, 'full'], [2, 'search']]), [source(1, 'a')], false, modeOf))
            .toEqual(new Map([[2, 'search']]));
    });
});

describe('serializeSelection', () => {
    it('returns the JSON of the form element sorted by source id', () => {
        expect(serializeSelection(new Map([[7, 'full'], [3, 'search']])))
            .toBe('[{"id":3,"mode":"search"},{"id":7,"mode":"full"}]');
        expect(serializeSelection(new Map())).toBe('[]');
    });
});

describe('toggleAllSelected', () => {
    it('selects all sources if one of them is not selected', () => {
        expect(toggleAllSelected(new Map([[1, 'full']]), [source(1, 'a'), source(2, 'b')], modeOf))
            .toEqual(new Map([[1, 'full'], [2, 'search']]));
    });

    it('deselects all sources if all of them are selected', () => {
        expect(toggleAllSelected(new Map([[1, 'full'], [2, 'search']]), [source(1, 'a'), source(2, 'b')], modeOf))
            .toEqual(new Map());
    });
});

describe('hasNoFilterMatch', () => {
    const groups = [{sources: [source(1, 'Photosynthesis')]}, {sources: [source(2, 'Volcanoes')]}];

    it('is false without a filter', () => {
        expect(hasNoFilterMatch('', groups)).toBe(false);
    });

    it('is false if a source of any group matches', () => {
        expect(hasNoFilterMatch('volcano', groups)).toBe(false);
    });

    it('is true if no source matches', () => {
        expect(hasNoFilterMatch('glacier', groups)).toBe(true);
    });
});
