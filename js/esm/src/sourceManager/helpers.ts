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
 * Types and pure helpers of the source management.
 *
 * @module     local_ai_content/sourceManager/helpers
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import type {
    CourseSection,
    IndexState,
    ModuleSource,
    SourceOverview,
} from '../api/types';
import {isFiltering, matchesFilter} from '../filter';

/** The classes of all source tables; styles.css gives them the same column widths. */
export const TABLE_CLASSES = 'table table-sm table-hover table-borderless align-middle local_ai_content-source-table';

/**
 * The classes of the element around a source table: styles.css stacks the cells of every row if the element is too narrow
 * for the table, e.g. in the source selector.
 */
export const TABLE_CONTAINER_CLASSES = 'table-responsive local_ai_content-source-table-container';

/** The prefix of the element ids of the source management, so they cannot collide with other ids of the page. */
export const ID_PREFIX = 'local_ai_content-manager';

/** Where a document belongs to. */
export type Scope = 'course' | 'global';

/** The actions and states shared by all activity and document rows. */
export type RowActions = {
    /** Whether the actions are disabled, e.g. while a request is running. */
    disabled: boolean;
    indexingAvailable: boolean;
    onShare: (cmIds: number[], documentIds: number[], enabled: boolean) => void;
    onIndex: (sourceIds: number[]) => void;
    onPreview: (name: string, sourceId: number, state: IndexState) => void;
};

/** The activities of a course section. */
export type SectionModules = {
    section: CourseSection;
    rows: ModuleSource[];
};

/**
 * Get the message of a failed action: the API layer rejects with an ApiError carrying the message of the server.
 */
export const errorMessage = (caught: unknown): string => caught instanceof Error ? caught.message : String(caught);

export const isActive = (state: IndexState): boolean => state.status === 'queued' || state.status === 'running';

/** Whether the action indexing a shared source with the embedding model of the current user is offered. */
export const canOfferIndexing = (state: IndexState, indexingAvailable: boolean): boolean =>
    indexingAvailable && (!state.hasIndex || (state.canIndexCurrentModel && state.currentModel !== null));

/** Whether a source can be indexed right now with the embedding model of the current user. */
export const isIndexable = (enabled: boolean, state: IndexState, indexingAvailable: boolean): boolean =>
    enabled && !isActive(state) && canOfferIndexing(state, indexingAvailable);

/** Whether a source is searchable with any embedding model, i.e. its content can be read from the vector store. */
export const isSearchable = (state: IndexState): boolean =>
    state.models.some(model => model.status === 'indexed' || model.status === 'outdated');

/**
 * Whether the preview shows an outdated content: the preview reads the searchable index of the own embedding model,
 * otherwise the first searchable one.
 */
export const isPreviewOutdated = (state: IndexState): boolean => {
    const searchable = state.models.filter(model => model.status === 'indexed' || model.status === 'outdated');
    const shown = searchable.find(model => model.model === state.currentModel) ?? searchable[0];
    return shown?.status === 'outdated';
};

/**
 * Return the sources matching the filter and which groups to show.
 *
 * Activities match by name, type and course section, documents by name and description. While filtering, groups
 * without matching sources are hidden.
 *
 * @param query The filter as typed by the user.
 * @param sectionsWithModules The course sections with their activities, empty in course formats without sections.
 * @param sources All listed sources.
 * @returns The matching sources and the groups to show.
 */
export const filterOverview = (
    query: string,
    sectionsWithModules: SectionModules[],
    {modules, courseDocuments, globalDocuments}: Pick<SourceOverview, 'modules' | 'courseDocuments' | 'globalDocuments'>,
) => {
    const filtering = isFiltering(query);
    const visibleSections = sectionsWithModules
        .map(({section, rows}) => ({
            section,
            rows: rows.filter(row => matchesFilter(query, row.name, row.modDisplayName, section.name)),
        }))
        .filter(entry => entry.rows.length > 0);
    const visibleModules = sectionsWithModules.length === 0
        ? modules.filter(row => matchesFilter(query, row.name, row.modDisplayName))
        : visibleSections.flatMap(entry => entry.rows);
    const visibleCourseDocuments = courseDocuments.filter(row => matchesFilter(query, row.name, row.description));
    const visibleGlobalDocuments = globalDocuments.filter(row => matchesFilter(query, row.name, row.description));
    return {
        visibleSections,
        visibleModules,
        visibleCourseDocuments,
        visibleGlobalDocuments,
        showModules: !filtering || visibleModules.length > 0,
        showCourseDocuments: !filtering || visibleCourseDocuments.length > 0,
        showGlobalDocuments: !filtering || visibleGlobalDocuments.length > 0,
        noMatch: filtering && visibleModules.length + visibleCourseDocuments.length + visibleGlobalDocuments.length === 0,
    };
};

/** Return a copy of the set with the ids added or removed. */
export const setIds = (current: Set<number>, ids: number[], select: boolean): Set<number> => {
    const next = new Set(current);
    for (const id of ids) {
        if (select) {
            next.add(id);
        } else {
            next.delete(id);
        }
    }

    return next;
};

export const countSelected = (ids: number[], selected: Set<number>): number => ids.filter(id => selected.has(id)).length;
