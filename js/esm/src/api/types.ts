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

/** One page of a collection. */
export type Collection<T> = {
    items: T[];
    pagination: Pagination;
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
    /** The time of the last indexing formatted in the date format and timezone of the user, null if never indexed. */
    lastIndexedLabel: string | null;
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
    /** The time of the last indexing formatted in the date format and timezone of the user, null if never indexed. */
    lastIndexedLabel: string | null;
    models: ModelIndexState[];
    currentModel: string | null;
    canIndexCurrentModel: boolean;
};

/** One chunk of a source as it is stored in the vector store, without the overlap with its predecessor. */
export type IndexedChunk = {
    chunk: number;
    content: string;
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
    /** Whether the content can be read, false only for shared activities which cannot be read anymore. */
    readable: boolean;
    indexState: IndexState;
};

/** A document source, as listed in the source overview. */
export type DocumentSource = {
    id: number;
    sourceType: 'document';
    contextId: number;
    cmId: null;
    name: string;
    description: string;
    /** The plain text content; for a document created from a file the extracted text, empty until it is extracted. */
    content: string;
    /** The name of the file of a document created from a file, null for a plain text document. */
    fileName: string | null;
    /** The download URL of the file, null for a plain text document. */
    fileUrl: string | null;
    enabled: boolean;
    canEdit: boolean;
    indexState: IndexState;
};

/** The source overview of a course, as returned by GET /contexts/{contextId}/source-overview. */
export type SourceOverview = {
    courseContextId: number;
    canManageGlobalSources: boolean;
    canUseGlobalSources: boolean;
    indexingAvailable: boolean;
    /** Why sources cannot be indexed, null if they can. */
    indexingUnavailableReason: 'novecstore' | 'noembedding' | null;
    /** The interval for polling the index states while sources are indexed. */
    pollIntervalSeconds: number;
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

/**
 * The fields sent when creating or updating a document: either the plain text content or the draft area containing the
 * file the content is extracted from. Without both, the content (or file) of an existing document is kept.
 */
export type DocumentInput = {
    name: string;
    description: string;
    content?: string;
    draftItemId?: number;
};

/** A file uploaded into a draft area of the current user with the file picker. */
export type UploadedFile = {
    draftItemId: number;
    fileName: string;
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
    /** The plain text description of the source, empty if it has none. */
    description: string;
    /** The url of the view page of the activity of a module source, null for other sources or activities without one. */
    url: string | null;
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

/** The available sources and the selection of a context, as returned by GET /contexts/{contextId}/source-selection. */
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
    /** Whether the current user may use the global documents; without, the global documents are not shown at all. */
    canUseGlobalSources: boolean;
    /** Number of characters of a complete content above which a warning is shown, 0 for no warning. */
    fullContentWarnChars: number;
    /** Number of characters of all complete contents above which a warning is shown, 0 for no warning. */
    fullContentTotalWarnChars: number;
    /** Whether the current user may manage the sources of the course of the context. */
    canManageSources: boolean;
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

/** A document selectable in a context, as returned by GET /contexts/{contextId}/selectable-documents/{sourceId}. */
export type SelectableDocument = {
    id: number;
    name: string;
    /** The plain text description, empty if it has none. */
    description: string;
    /** The plain text content; for a document created from a file the extracted text, empty until it is extracted. */
    content: string;
    /** The name of the file of a document created from a file, null for a plain text document. */
    fileName: string | null;
    /** The download URL of the file, null for a plain text document. */
    fileUrl: string | null;
};
