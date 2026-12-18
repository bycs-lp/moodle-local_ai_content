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
 * @module     local_ai_content/sourceSelector/helpers
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import type {
    ContextSourceSelection,
    CourseSection,
    SelectionMode,
    SourceOption,
} from '../api/types';
import {isFiltering, matchesFilter} from '../filter';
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
 * Return a copy of the selection with the sources selected or deselected. Sources which are already selected keep their
 * mode.
 *
 * @param selection The selection to change.
 * @param sources The sources to select or deselect.
 * @param select Whether to select the sources.
 * @param modeOf Returns the mode a newly selected source is selected with.
 * @returns The changed selection.
 */
export const setSelected = (
    selection: Selection,
    sources: SourceOption[],
    select: boolean,
    modeOf: (source: SourceOption) => SelectionMode,
): Selection => {
    const next = new Map(selection);
    for (const source of sources) {
        if (!select) {
            next.delete(source.id);
        } else if (!next.has(source.id)) {
            next.set(source.id, modeOf(source));
        }
    }

    return next;
};

/**
 * Return the selection after the user clicked the checkbox selecting several sources at once: all of them are deselected
 * if all are selected, otherwise all are selected.
 *
 * @param selection The selection to change.
 * @param sources The sources of the checkbox.
 * @param modeOf Returns the mode a newly selected source is selected with.
 * @returns The changed selection.
 */
export const toggleAllSelected = (
    selection: Selection,
    sources: SourceOption[],
    modeOf: (source: SourceOption) => SelectionMode,
): Selection => setSelected(selection, sources, sources.some(source => !selection.has(source.id)), modeOf);

/**
 * Return the JSON of a selection as submitted by the form element local_ai_content\form\source_selector_element: a list of
 * {id, mode} sorted by source id, like the element renders it.
 *
 * @param selection The selected sources with their mode.
 * @returns The JSON of the selection.
 */
export const serializeSelection = (selection: Selection): string =>
    JSON.stringify([...selection].sort(([first], [second]) => first - second).map(([id, mode]) => ({id, mode})));

/** The groups of own sources of a context. */
type OwnSourceGroups = Pick<ContextSourceSelection, 'globalDocuments' | 'courseActivities' | 'courseDocuments'>;

/**
 * Return the own sources of the context (documents and activities), without the sources of other courses.
 *
 * @param sources The selectable sources of the context.
 * @returns The documents and activities of the context.
 */
export const ownSources = (sources: OwnSourceGroups): SourceOption[] =>
    [...sources.globalDocuments, ...sources.courseActivities, ...sources.courseDocuments];

/**
 * Return the id of an element of the selector, unique per selector on the page.
 *
 * @param instanceId The id of the selector instance, from useId().
 * @param name The name of the element, e.g. "filter" or the prefix of the rows of a list.
 * @returns The id of the element, prefixed with the plugin and the selector instance.
 */
export const selectorElementId = (instanceId: string, name: string): string =>
    `local_ai_content-source-selector-${instanceId}-${name}`;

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

/**
 * Return whether a filter is entered but no source of the groups matches it.
 *
 * @param filter The filter as typed by the user.
 * @param groups The sources of every group with the course sections of the activities, if grouped by section.
 * @returns Whether to show that nothing matches.
 */
export const hasNoFilterMatch = (
    filter: string,
    groups: Array<{sources: SourceOption[]; sections?: CourseSection[]}>,
): boolean => isFiltering(filter)
    && groups.every(({sources, sections}) => filterSources(filter, sources, sections).visible.length === 0);
