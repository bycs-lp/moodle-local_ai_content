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
 * Data types of the REST API of local_ai_content.
 *
 * @module     local_ai_content/api/types
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/** The pagination of a paged list. */
export type Pagination = {
    page: number;
    pageSize: number;
    totalItems: number;
};

/** A course section containing activities. */
export type CourseSection = {
    id: number;
    name: string;
};

/** The indexing state of one source for one embedding model. */
export type ModelIndexState = {
    model: string;
    status: 'queued' | 'running' | 'indexed' | 'failed' | 'outdated';
    statusLabel: string;
    lastIndexedAt: string | null;
};

/** The complete indexing state of one source. */
export type IndexState = {
    sourceId: number;
    status: 'idle' | 'queued' | 'running' | 'indexed' | 'failed' | 'outdated';
    statusLabel: string;
    hasIndex: boolean;
    percent: number;
    message: string;
    debugInfo: string;
    lastIndexedAt: string | null;
    models: ModelIndexState[];
    currentModel: string | null;
    canIndexCurrentModel: boolean;
};

/** The index states of the sources of a course, as returned by GET /contexts/{contextId}/index-states. */
export type IndexStates = {
    items: IndexState[];
    /** The poll interval suggested by the server. */
    pollIntervalSeconds: number;
};

/** One page of the chunks of a source as they are stored in the vector store. */
export type IndexedChunks = {
    /** The chunks in content order; their contents joined result in the searchable text. */
    items: Array<{chunk: number; content: string}>;
    pagination: Pagination;
};

/** An activity of the course with its source, if it has one. */
export type ModuleSource = {
    cmId: number;
    modName: string;
    modDisplayName: string;
    iconUrl: string;
    name: string;
    /** The url of the view page of the activity, null if it has none. */
    url: string | null;
    /** The course section of the activity in course formats with sections, null otherwise. */
    sectionId: number | null;
    /** The id of the source, 0 if the activity has never been shared. */
    sourceId: number;
    enabled: boolean;
    indexState: IndexState;
};

/** A document source. */
export type DocumentSource = {
    id: number;
    name: string;
    description: string;
    content: string;
    enabled: boolean;
    canEdit: boolean;
    indexState: IndexState;
};

/** The sources managed on the management page of a course, as returned by GET /contexts/{contextId}/sources. */
export type SourceOverview = {
    courseContextId: number;
    canManageGlobalSources: boolean;
    indexingAvailable: boolean;
    /** Why sources cannot be indexed, null if they can. */
    indexingUnavailableReason: 'novecstore' | 'noembedding' | null;
    /** The course sections containing activities in course page order, empty in course formats without sections. */
    courseSections: CourseSection[];
    modules: ModuleSource[];
    globalDocuments: DocumentSource[];
    courseDocuments: DocumentSource[];
};

/** The editable fields of a document source. */
export type DocumentFields = {
    name: string;
    description: string;
    content: string;
};

/** How a selected source is used: search the relevant passages or add the complete content. */
export type SelectionMode = 'search' | 'full';

/** A single selectable source. */
export type SourceOption = {
    id: number;
    cmId: number | null;
    name: string;
    sourceType: string;
    /** Human-readable type of the source, for module sources the activity type. */
    typeName: string;
    /** Url of the activity icon for module sources, empty otherwise. */
    iconUrl: string;
    /** Name of the course or system the source belongs to. */
    origin: string;
    /** The modes the source can be selected with. */
    modes: SelectionMode[];
    /** Number of characters of the content, null if unknown. */
    contentLength: number | null;
    /** Id of the course section of an activity in a course format with sections, null otherwise. */
    sectionId: number | null;
    /** Whether the content changed since the source was indexed with the embedding model of the current user. */
    outdated: boolean;
};

/** A selected source with the mode it is used with. */
export type SelectedSource = {
    id: number;
    mode: SelectionMode;
};

/** The available sources and the selection of a context, as returned by GET /contexts/{contextId}/source-selections. */
export type ContextSourceSelection = {
    globalDocuments: SourceOption[];
    courseActivities: SourceOption[];
    /** The document sources of the course of the context. */
    courseDocuments: SourceOption[];
    externalSources: SourceOption[];
    /** The sections of the course activities in course order, empty if the course format has no sections. */
    courseSections: CourseSection[];
    /** The selected sources with their mode, sorted by id. */
    selectedSources: SelectedSource[];
    /** Whether the current user may change the selection of the context. */
    canSelect: boolean;
    /** Number of characters of a complete content above which a warning is shown, 0 for no warning. */
    fullContentWarnChars: number;
    /** Number of characters of all complete contents above which a warning is shown, 0 for no warning. */
    fullContentTotalWarnChars: number;
};

/** The sources of another course that can be added to the selection of a context. */
export type ImportableSources = {
    courseActivities: SourceOption[];
    courseDocuments: SourceOption[];
};

/** A course to add sources from. */
export type ImportableCourse = {
    id: number;
    name: string;
    shortName: string;
};

/** One page of the courses to add sources from. */
export type ImportableCourses = {
    items: ImportableCourse[];
    pagination: Pagination;
};
