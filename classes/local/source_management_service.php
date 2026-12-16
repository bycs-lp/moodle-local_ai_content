<?php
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

namespace local_ai_content\local;

use core\exception\access_denied_exception;
use core\exception\not_found_exception;
use core\output\stored_progress_bar;
use local_ai_content\exception\validation_failed_exception;

/**
 * Service behind the source management of a course: module sources of the course and course/global document sources.
 *
 * The callers have to enforce the course management access ({@see access_guard::require_manage_access()}) and pass the
 * resulting course context. Access to single document sources (course vs. global) is checked here.
 *
 * Obtain it via dependency injection.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class source_management_service {
    /** @var string Scope of document sources attached to the course. */
    public const SCOPE_COURSE = 'course';

    /** @var string Scope of document sources attached to the system context (global documents). */
    public const SCOPE_GLOBAL = 'global';

    /**
     * Constructor.
     */
    public function __construct(
        /** @var index_service Service controlling the indexing of sources. */
        private readonly index_service $indexservice,
        /** @var source_content_reader Reader of the indexable content of sources. */
        private readonly source_content_reader $contentreader,
        /** @var access_guard Enforces the access rules for the current user. */
        private readonly access_guard $accessguard,
        /** @var course_structure Reader of the course structure. */
        private readonly course_structure $coursestructure,
        /** @var index_status_service Service deriving the indexing states of sources. */
        private readonly index_status_service $statusservice,
        /** @var source_deletion_service Service deleting sources. */
        private readonly source_deletion_service $deletionservice,
        /** @var document_file_service Service managing the files of documents. */
        private readonly document_file_service $fileservice,
    ) {
    }

    /**
     * Return the module and document sources of a course for the management UI.
     *
     * @param \core\context\course $coursecontext The context of the course whose sources are managed.
     * @return array Course context id, whether global sources may be used and managed, whether sources can be indexed (and if
     *     not, why not), the poll interval of the index states, the rows of modules (in course page order), global documents
     *     (only if they may be used or managed) and course documents (see {@see self::get_source_item()}) and, in course
     *     formats with sections, the sections containing module rows.
     */
    public function get_overview(\core\context\course $coursecontext): array {
        $canmanageglobalsources = $this->accessguard->can_manage_global_sources();
        $canuseglobalsources = $this->accessguard->can_use_global_sources();
        $indexingunavailablereason = $this->indexservice->get_indexing_unavailable_reason($coursecontext->id);
        [$modulerows, $coursesections] = $this->get_module_rows($coursecontext);

        return [
            'courseContextId' => $coursecontext->id,
            'canManageGlobalSources' => $canmanageglobalsources,
            'canUseGlobalSources' => $canuseglobalsources,
            'indexingAvailable' => $indexingunavailablereason === null,
            'indexingUnavailableReason' => $indexingunavailablereason,
            'pollIntervalSeconds' => stored_progress_bar::get_timeout(),
            'courseSections' => $coursesections,
            'modules' => $modulerows,
            'globalDocuments' => $canuseglobalsources || $canmanageglobalsources ? $this->get_document_rows(SYSCONTEXTID) : [],
            'courseDocuments' => $this->get_document_rows($coursecontext->id),
        ];
    }

    /**
     * Share module and document sources with AI or stop sharing them, creating the sources of modules without one.
     *
     * Either all or none of the sources are changed, see {@see self::set_enabled()}.
     *
     * @param \core\context\course $coursecontext The context of the course whose sources are managed.
     * @param array<int, bool> $modulestates Whether to share the course modules, indexed by course module id.
     * @param array<int, bool> $documentstates Whether to share the document sources, indexed by source id.
     */
    public function set_sources_enabled(\core\context\course $coursecontext, array $modulestates, array $documentstates): void {
        global $DB;

        $documents = $this->load_managed_documents($coursecontext, array_keys($documentstates));
        $this->require_course_modules($coursecontext, array_keys($modulestates));
        $this->require_supported_modules($coursecontext, array_keys(array_filter($modulestates)));
        $indexingavailable = in_array(true, [...$modulestates, ...$documentstates], true)
            && $this->indexservice->is_indexing_available($coursecontext->id);

        $transaction = $DB->start_delegated_transaction();
        $modulesources = $this->get_or_create_module_sources($coursecontext, array_keys($modulestates));
        foreach ([true, false] as $enabled) {
            $sources = array_merge(
                array_filter($modulesources, fn(source $source): bool => $modulestates[$source->get_cmid()] === $enabled),
                array_filter($documents, fn(source $source): bool => $documentstates[$source->get_id()] === $enabled),
            );
            if (!empty($sources)) {
                $this->set_enabled($sources, $enabled, $indexingavailable);
            }
        }
        $transaction->allow_commit();
    }

    /**
     * Create a document source in the course or, with the required capability, as global document.
     *
     * New documents are shared with AI right away, see {@see self::set_enabled()}. A document created from a file gets its
     * content from the file when it is indexed, see {@see document_file_service}.
     *
     * @param \core\context\course $coursecontext The context of the course whose sources are managed.
     * @param string $scope One of the SCOPE_* constants.
     * @param string $name The name of the document.
     * @param string $description The description of the document.
     * @param string $content The plain text content of the document, empty for a document created from a file.
     * @param ?int $draftitemid The draft area containing the file of the document, null for a plain text document.
     * @return source The created document source.
     * @throws validation_failed_exception If the scope, the file or the content is invalid.
     */
    public function create_document(
        \core\context\course $coursecontext,
        string $scope,
        string $name,
        string $description,
        string $content,
        ?int $draftitemid = null,
    ): source {
        $contextid = $this->resolve_document_contextid($coursecontext, $scope);
        if ($draftitemid !== null) {
            if ($content !== '') {
                throw new validation_failed_exception('content', validation_failed_exception::CODE_READONLY);
            }
            $this->fileservice->get_valid_draft_file($coursecontext, $draftitemid);
        }

        $documentsource = new source();
        $documentsource->set_contextid($contextid);
        $documentsource->set_sourcetype(source::TYPE_DOCUMENT);
        $documentsource->set_name($name);
        $documentsource->set_description($description);
        $documentsource->set_content($content);
        $documentsource->set_enabled(false);
        $documentsource->store();
        if ($draftitemid !== null) {
            $this->fileservice->save_draft_file($documentsource, $draftitemid);
        }
        $this->set_enabled(
            [$documentsource],
            true,
            $this->indexservice->is_indexing_available($coursecontext->id),
        );
        return $documentsource;
    }

    /**
     * Update a document source and re-index it if its content or file changed while indexing is switched on.
     *
     * @param \core\context\course $coursecontext The context of the course whose sources are managed.
     * @param source $source The source of the course or global document.
     * @param ?string $name The new name, null to keep the current one.
     * @param ?string $description The new description, null to keep the current one.
     * @param ?string $content The new content, null to keep the current one. The content of a document created from a file
     *     is extracted from the file and cannot be changed.
     * @param ?int $draftitemid The draft area containing the new file of the document, null to keep the current file.
     * @throws validation_failed_exception If a field of an activity source, the content of a document with a file or an
     *     invalid file is given.
     */
    public function update_document(
        \core\context\course $coursecontext,
        source $source,
        ?string $name,
        ?string $description,
        ?string $content,
        ?int $draftitemid = null,
    ): void {
        $this->require_source_of_course($coursecontext, $source);
        if ($source->get_sourcetype() !== source::TYPE_DOCUMENT) {
            $fields = array_filter(
                ['name' => $name, 'description' => $description, 'content' => $content, 'draftItemId' => $draftitemid],
                static fn(string|int|null $value): bool => $value !== null,
            );
            if (!empty($fields)) {
                throw new validation_failed_exception(array_key_first($fields), validation_failed_exception::CODE_READONLY);
            }
            return;
        }
        $this->accessguard->require_document_manage_access($coursecontext, $source);
        if ($content !== null && ($draftitemid !== null || $this->fileservice->get_file($source) !== null)) {
            throw new validation_failed_exception('content', validation_failed_exception::CODE_READONLY);
        }
        if ($draftitemid !== null) {
            $this->fileservice->get_valid_draft_file($coursecontext, $draftitemid);
        }

        $contentchanged = $draftitemid !== null || ($content !== null && (string) $source->get_content() !== $content);

        if ($name !== null) {
            $source->set_name($name);
        }
        if ($description !== null) {
            $source->set_description($description);
        }
        if ($content !== null) {
            $source->set_content($content);
        }
        $source->store();
        if ($draftitemid !== null) {
            $this->fileservice->save_draft_file($source, $draftitemid);
        }

        if ($contentchanged && $this->statusservice->get_state($source)->has_index()) {
            $this->indexservice->reindex_changed_source($source);
        }
    }

    /**
     * Delete a document source together with its selections and vectors.
     *
     * @param \core\context\course $coursecontext The context of the course whose sources are managed.
     * @param source $source The source of the course or global document.
     * @throws access_denied_exception If the source is an activity source, which only stops being shared.
     */
    public function delete_document(\core\context\course $coursecontext, source $source): void {
        $this->require_source_of_course($coursecontext, $source);
        if ($source->get_sourcetype() !== source::TYPE_DOCUMENT) {
            throw new access_denied_exception('nopermissions', 'error', '', get_string('delete'));
        }
        $this->accessguard->require_document_manage_access($coursecontext, $source);
        $this->deletionservice->delete_source($source);
    }

    /**
     * Read one page of the chunks of a module or document source as they are stored in the vector store.
     *
     * Global documents are listed in the source management of every course, so their content can be read from there too.
     *
     * @param \core\context\course $coursecontext The context of the course whose sources are managed.
     * @param source $source The source.
     * @param int $page The page, starting at 1.
     * @param int $pagesize The number of chunks per page.
     * @return array The page, see {@see index_service::get_indexed_chunks()}.
     */
    public function get_indexed_chunks(\core\context\course $coursecontext, source $source, int $page, int $pagesize): array {
        $this->require_source_of_course($coursecontext, $source);
        return $this->indexservice->get_indexed_chunks($source, $page, $pagesize);
    }

    /**
     * Return the API representation of one module or document source listed in the source management of a course.
     *
     * Global documents are listed in the source management of every course.
     *
     * @param \core\context\course $coursecontext The context of the course whose sources are managed.
     * @param source $source The source.
     * @return array The source, see {@see self::build_source_item()}.
     */
    public function get_source_item(\core\context\course $coursecontext, source $source): array {
        $this->require_source_of_course($coursecontext, $source);
        return $this->build_source_item($source, $this->statusservice->get_state($source), $this->fileservice->get_file($source));
    }

    /**
     * Build the API representation of a module or document source.
     *
     * @param source $source The source.
     * @param index_state $state The index state of the source.
     * @param ?\stored_file $file The file of a document created from a file, null otherwise.
     * @return array The source with its index state, its file and whether the current user may edit it.
     */
    private function build_source_item(source $source, index_state $state, ?\stored_file $file): array {
        $isdocument = $source->get_sourcetype() === source::TYPE_DOCUMENT;
        return [
            'id' => $source->get_id(),
            'sourceType' => $source->get_sourcetype(),
            'contextId' => $source->get_contextid(),
            'cmId' => $source->get_cmid(),
            'name' => (string) $source->get_name(),
            'description' => (string) $source->get_description(),
            // The content of activities is read from the activity, it is not stored in the source.
            'content' => $isdocument ? (string) $source->get_content() : null,
            'fileName' => $file?->get_filename(),
            'fileUrl' => $file === null ? null : $this->fileservice->get_file_url($file)->out(false),
            'enabled' => $source->get_enabled(),
            'canEdit' => $isdocument
                && ($source->get_contextid() !== SYSCONTEXTID || $this->accessguard->can_manage_global_sources()),
            'indexState' => $state->to_array(),
        ];
    }

    /**
     * Build the rows of all modules of the course whose content can be read or which are shared, in course page order.
     *
     * @param \core\context\course $coursecontext The context of the course.
     * @return array{0: array[], 1: array<int, array{id: int, name: string}>} The module rows and, if the course format
     *     uses sections, the sections containing at least one row (empty otherwise).
     */
    private function get_module_rows(\core\context\course $coursecontext): array {
        $modinfo = get_fast_modinfo($coursecontext->instanceid);
        $cms = $modinfo->get_cms();
        if (empty($cms)) {
            return [[], []];
        }

        $modulesources = source::get_records_by_cmids(array_keys($cms));
        $sourcebycmid = [];
        foreach ($modulesources as $modulesource) {
            $sourcebycmid[$modulesource->get_cmid()] = $modulesource;
        }
        $states = $this->statusservice->get_states($modulesources);

        // Shared modules stay listed even if no longer supported (e.g. converter removed), so they can stop being shared.
        $readable = [];
        $modulerows = $this->coursestructure->get_module_rows(
            $modinfo,
            function (\core_course\cm_info $cm) use ($sourcebycmid, &$readable): bool {
                if (!empty($cm->deletioninprogress)) {
                    return false;
                }
                $readable[$cm->id] = $this->contentreader->is_module_supported($cm);
                return $readable[$cm->id] || (isset($sourcebycmid[$cm->id]) && $sourcebycmid[$cm->id]->get_enabled());
            }
        );
        $rows = [];
        foreach ($modulerows->rows as $row) {
            $modulesource = $sourcebycmid[$row->cmid] ?? null;
            $rows[] = $row->to_array() + [
                'sourceId' => $modulesource ? $modulesource->get_id() : 0,
                'enabled' => $modulesource ? $modulesource->get_enabled() : false,
                'readable' => $readable[$row->cmid],
                'indexState' => $modulesource
                    ? $states[$modulesource->get_id()]->to_array()
                    : index_state::unmanaged()->to_array(),
            ];
        }

        return [$rows, array_map(static fn(course_section_row $section): array => $section->to_array(), $modulerows->sections)];
    }

    /**
     * Build the rows of the document sources of one context.
     *
     * @param int $contextid The context id.
     * @return array[] The document rows sorted by name, see {@see self::build_source_item()}.
     */
    private function get_document_rows(int $contextid): array {
        $sources = array_filter(
            source::get_records_by_contextids([$contextid]),
            static fn(source $source): bool => $source->get_sourcetype() === source::TYPE_DOCUMENT
        );
        $states = $this->statusservice->get_states($sources);
        $files = $this->fileservice->get_files($sources);
        $rows = [];
        foreach ($sources as $documentsource) {
            $rows[] = $this->build_source_item(
                $documentsource,
                $states[$documentsource->get_id()],
                $files[$documentsource->get_id()] ?? null,
            );
        }

        usort($rows, static fn(array $a, array $b): int => strcmp($a['name'], $b['name']));
        return $rows;
    }

    /**
     * Share sources with AI or stop sharing them.
     *
     * Sharing a source allows AI features to read its content. If the current user can index sources, the sources are
     * indexed right away so that they can also be searched (RAG). Otherwise they are only shared and can be indexed later.
     * Stopping to share a source also removes its index. Sources already in the requested state are not changed.
     *
     * @param source[] $sources The module or document sources.
     * @param bool $enabled Whether the sources are shared with AI.
     * @param bool $indexingavailable Whether the current user can index sources in the managed course.
     */
    private function set_enabled(array $sources, bool $enabled, bool $indexingavailable): void {
        $changed = array_filter($sources, static fn(source $source): bool => $source->get_enabled() !== $enabled);
        foreach ($changed as $source) {
            $source->set_enabled($enabled);
        }

        // Starting and stopping the indexing store the sources.
        if (!$enabled) {
            $this->indexservice->stop_sources($changed);
        } else if ($indexingavailable) {
            $this->indexservice->start_sources($changed);
        } else {
            foreach ($changed as $source) {
                $source->store();
            }
        }
    }

    /**
     * Require that a source is listed in the source management of the course: an activity or document source of the course
     * or a global document.
     *
     * @param \core\context\course $coursecontext The context of the course whose sources are managed.
     * @param source $source The source.
     * @throws not_found_exception If the source is not listed in the source management of the course.
     */
    private function require_source_of_course(\core\context\course $coursecontext, source $source): void {
        $iscoursesource = $source->get_contextid() === $coursecontext->id
            && in_array($source->get_sourcetype(), [source::TYPE_MODULE, source::TYPE_DOCUMENT], true);
        $isglobaldocument = $source->get_contextid() === SYSCONTEXTID && $source->get_sourcetype() === source::TYPE_DOCUMENT;
        if (!$iscoursesource && !$isglobaldocument) {
            throw new not_found_exception('source', (string) $source->get_id());
        }
    }

    /**
     * Load document sources and require the permission to manage them from the course.
     *
     * @param \core\context\course $coursecontext The context of the course whose sources are managed.
     * @param int[] $sourceids The document source ids.
     * @return source[] The document sources, one per distinct id.
     * @throws not_found_exception If there is no document source of the course or global document with one of the ids.
     */
    private function load_managed_documents(\core\context\course $coursecontext, array $sourceids): array {
        $sources = source::get_records_by_ids($sourceids);
        $documents = [];
        foreach (array_unique($sourceids) as $sourceid) {
            $source = $sources[$sourceid] ?? null;
            if ($source === null || $source->get_sourcetype() !== source::TYPE_DOCUMENT) {
                throw new not_found_exception('document source', (string) $sourceid);
            }
            $this->require_source_of_course($coursecontext, $source);
            $this->accessguard->require_document_manage_access($coursecontext, $source);
            $documents[] = $source;
        }
        return $documents;
    }

    /**
     * Resolve the context of a new document from its scope.
     *
     * @param \core\context\course $coursecontext The context of the course whose sources are managed.
     * @param string $scope One of the SCOPE_* constants.
     * @return int The context id.
     * @throws validation_failed_exception If the scope is unknown.
     */
    private function resolve_document_contextid(\core\context\course $coursecontext, string $scope): int {
        if ($scope === self::SCOPE_COURSE) {
            return $coursecontext->id;
        }

        if ($scope === self::SCOPE_GLOBAL) {
            $this->accessguard->require_manage_global_sources();
            return SYSCONTEXTID;
        }

        throw new validation_failed_exception('scope', validation_failed_exception::CODE_INVALID);
    }

    /**
     * Require that course modules belong to the course.
     *
     * @param \core\context\course $coursecontext The context of the course.
     * @param int[] $cmids The course module ids.
     * @throws not_found_exception If a course module does not belong to the course.
     */
    private function require_course_modules(\core\context\course $coursecontext, array $cmids): void {
        $cms = get_fast_modinfo($coursecontext->instanceid)->get_cms();
        foreach ($cmids as $cmid) {
            if (!isset($cms[$cmid])) {
                throw new not_found_exception('course module', (string) $cmid);
            }
        }
    }

    /**
     * Require that the content of course modules of the course can be read, e.g. that a converter for the file of a resource
     * is configured.
     *
     * @param \core\context\course $coursecontext The context of the course.
     * @param int[] $cmids The course module ids, see {@see self::require_course_modules()}.
     * @throws validation_failed_exception If the content of a course module cannot be read.
     */
    private function require_supported_modules(\core\context\course $coursecontext, array $cmids): void {
        $modinfo = get_fast_modinfo($coursecontext->instanceid);
        foreach ($cmids as $cmid) {
            if (!$this->contentreader->is_module_supported($modinfo->get_cm($cmid))) {
                throw new validation_failed_exception('modules.cmId', validation_failed_exception::CODE_INVALID);
            }
        }
    }

    /**
     * Find the sources of course modules of the course or create them (disabled).
     *
     * The names of existing sources are updated to the current names of the course modules.
     *
     * @param \core\context\course $coursecontext The context of the course the modules belong to.
     * @param int[] $cmids The course module ids, see {@see self::require_course_modules()}.
     * @return source[] The module sources, one per distinct course module id.
     */
    private function get_or_create_module_sources(\core\context\course $coursecontext, array $cmids): array {
        $modinfo = get_fast_modinfo($coursecontext->instanceid);
        $sourcebycmid = [];
        foreach (source::get_records_by_cmids($cmids) as $modulesource) {
            if ($modulesource->get_sourcetype() === source::TYPE_MODULE) {
                $sourcebycmid[$modulesource->get_cmid()] = $modulesource;
            }
        }

        $cms = $modinfo->get_cms();
        $modulesources = [];
        foreach (array_unique($cmids) as $cmid) {
            $modulesource = $sourcebycmid[$cmid] ?? null;
            if ($modulesource === null) {
                $modulesource = new source();
                $modulesource->set_sourcetype(source::TYPE_MODULE);
                $modulesource->set_cmid($cmid);
                $modulesource->set_enabled(false);
            }
            $modulesource->set_contextid($coursecontext->id);
            $modulesource->set_name((string) $cms[$cmid]->name);
            $modulesource->store();
            $modulesources[] = $modulesource;
        }
        return $modulesources;
    }
}
