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
 * Types and pure helpers of the source selector.
 *
 * @module     local_ai_content/source_selector/helpers
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import type {CourseSection, SelectionMode, SourceOption} from '../api/types';
import {matchesFilter} from '../source_ui';
import type {StringParams} from '@moodle/lms/core/stringUtils';

/** Approximate number of characters of one page, used to show the size of a source. */
const PAGE_CHARS = 3000;

/** The selection modes in display order. */
export const MODES: SelectionMode[] = ['full', 'search'];

/** Icons of the selection modes. */
export const MODE_ICONS: Record<SelectionMode, string> = {
    full: 'fa-file-lines',
    search: 'fa-magnifying-glass',
};

/** The selected sources with their selection mode. */
export type Selection = Map<number, SelectionMode>;

/** Props shared by the components rendering source rows. */
export type RowContext = {
    /** Prefix of the element ids, unique per selector instance and list. */
    idPrefix: string;
    selection: Selection;
    /** Whether the selection is shown read-only. */
    readOnly: boolean;
    /** Characters of a complete content above which a warning is shown, 0 for no warning. */
    warnChars: number;
    onToggle: (source: SourceOption) => void;
    onModeChange?: (source: SourceOption, mode: SelectionMode) => void;
    onRemove?: (source: SourceOption) => void;
    onToggleAll: (sources: SourceOption[]) => void;
};

/**
 * Return the mode a source is selected with, preferring the given one.
 *
 * @param source The source to choose the mode for.
 * @param preferred The mode to use if the source supports it.
 * @returns The preferred mode if the source supports it, otherwise the first supported mode.
 */
export const chooseMode = (source: SourceOption, preferred: SelectionMode): SelectionMode =>
    source.modes.includes(preferred) ? preferred : source.modes[0];

/**
 * Return the string describing the size of a content.
 *
 * @param length The number of characters, null if unknown.
 * @returns The string identifier and its parameter.
 */
export const getSizeString = (length: number | null): [string, StringParams | undefined] => {
    if (length === null) {
        return ['selector_size_unknown', undefined];
    }

    if (length < PAGE_CHARS) {
        return ['selector_size_lessthanpage', undefined];
    }

    const pages = Math.round(length / PAGE_CHARS);
    return pages <= 1 ? ['selector_size_page', undefined] : ['selector_size_pages', pages];
};

/**
 * Return the sources matching the filter: by name and type, activities also by their course section.
 *
 * @param filter The filter as typed by the user.
 * @param sources The sources of a group.
 * @param sections The course sections of the activities, empty if the group is not split into sections.
 * @returns The matching sources and their course sections, no sections if the sources are not grouped by section.
 */
export const filterSources = (filter: string, sources: SourceOption[], sections: CourseSection[] = []) => {
    const grouped = sections.some(section => sources.some(source => source.sectionId === section.id));
    if (!grouped) {
        return {visible: sources.filter(source => matchesFilter(filter, source.name, source.typeName)), sectionsWithSources: []};
    }

    const sectionsWithSources = sections
        .map(section => ({
            section,
            sources: sources.filter(source => source.sectionId === section.id
                && matchesFilter(filter, source.name, source.typeName, section.name)),
        }))
        .filter(entry => entry.sources.length > 0);
    return {visible: sectionsWithSources.flatMap(entry => entry.sources), sectionsWithSources};
};
