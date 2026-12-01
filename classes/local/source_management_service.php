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
     *
     * @param index_service $indexservice Service controlling the indexing of sources.
     * @param source_content_reader $contentreader Reader of the indexable content of sources.
     * @param access_guard $accessguard Enforces the access rules for the current user.
     * @param course_structure $coursestructure Reader of the course structure.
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
    ) {
    }

    /**
     * Return the module and document sources of a course for the management UI.
     *
     * @param \context_course $coursecontext The context of the course whose sources are managed.
     * @return array Course context id, whether global sources may be managed, whether sources can be indexed (and if not,
     *     why not), the rows of modules (in course page order), global and course documents and, in course formats with
     *     sections, the sections containing module rows.
     */
    public function get_overview(\context_course $coursecontext): array {
        $canmanageglobalsources = $this->accessguard->can_manage_global_sources();
        $indexingunavailablereason = $this->indexservice->get_indexing_unavailable_reason($coursecontext->id);
        [$modulerows, $coursesections] = $this->get_module_rows($coursecontext);

        return [
            'courseContextId' => $coursecontext->id,
            'canManageGlobalSources' => $canmanageglobalsources,
            'indexingAvailable' => $indexingunavailablereason === null,
            'indexingUnavailableReason' => $indexingunavailablereason,
            'courseSections' => $coursesections,
            'modules' => $modulerows,
            'globalDocuments' => $this->get_document_rows(SYSCONTEXTID, $canmanageglobalsources),
            'courseDocuments' => $this->get_document_rows($coursecontext->id, true),
        ];
    }

    /**
     * Share module and document sources with AI or stop sharing them, creating the sources of modules without one.
     *
     * Either all or none of the sources are changed, see {@see self::set_enabled()}.
     *
     * @param \context_course $coursecontext The context of the course whose sources are managed.
     * @param int[] $cmids The ids of the course modules.
     * @param int[] $documentids The ids of the document sources.
     * @param bool $enabled Whether the sources are shared with AI.
     */
    public function set_sources_enabled(\context_course $coursecontext, array $cmids, array $documentids, bool $enabled): void {
        global $DB;

        $documents = $this->load_managed_documents($coursecontext, $documentids);
        $indexingavailable = $enabled && $this->indexservice->is_indexing_available($coursecontext->id);

        $transaction = $DB->start_delegated_transaction();
        $modulesources = $this->get_or_create_module_sources($coursecontext, $cmids);
        $this->set_enabled(array_merge($modulesources, $documents), $enabled, $indexingavailable);
        $transaction->allow_commit();
    }

    /**
     * Create a document source in the course or, with the required capability, as global document.
     *
     * New documents are shared with AI right away, see {@see self::set_enabled()}.
     *
     * @param \context_course $coursecontext The context of the course whose sources are managed.
     * @param string $scope One of the SCOPE_* constants.
     * @param string $name The name of the document.
     * @param string $description The description of the document.
     * @param string $content The plain text content of the document.
     * @return source The created document source.
     */
    public function create_document(
        \context_course $coursecontext,
        string $scope,
        string $name,
        string $description,
        string $content,
    ): source {
        $documentsource = new source();
        $documentsource->set_contextid($this->resolve_document_contextid($coursecontext, $scope));
        $documentsource->set_sourcetype(source::TYPE_DOCUMENT);
        $documentsource->set_name($name);
        $documentsource->set_description($description);
        $documentsource->set_content($content);
        $documentsource->set_enabled(false);
        $documentsource->store();
        $this->set_enabled(
            [$documentsource],
            true,
            $this->indexservice->is_indexing_available($coursecontext->id),
        );
        return $documentsource;
    }

    /**
     * Update a document source and re-index it if its content changed while indexing is switched on.
     *
     * @param \context_course $coursecontext The context of the course whose sources are managed.
     * @param int $sourceid The document source id.
     * @param ?string $name The new name, null to keep the current one.
     * @param ?string $description The new description, null to keep the current one.
     * @param ?string $content The new content, null to keep the current one.
     */
    public function update_document(
        \context_course $coursecontext,
        int $sourceid,
        ?string $name,
        ?string $description,
        ?string $content,
    ): void {
        $documentsource = $this->load_managed_document($coursecontext, $sourceid);

        $contentchanged = $content !== null && (string) $documentsource->get_content() !== $content;

        if ($name !== null) {
            $documentsource->set_name($name);
        }
        if ($description !== null) {
            $documentsource->set_description($description);
        }
        if ($content !== null) {
            $documentsource->set_content($content);
        }
        $documentsource->store();

        if ($contentchanged && $this->indexservice->get_state($documentsource)->has_index()) {
            $this->indexservice->reindex_changed_source($documentsource);
        }
    }

    /**
     * Delete a document source together with its selections and vectors.
     *
     * @param \context_course $coursecontext The context of the course whose sources are managed.
     * @param int $sourceid The document source id.
     */
    public function delete_document(\context_course $coursecontext, int $sourceid): void {
        $this->indexservice->delete_source($this->load_managed_document($coursecontext, $sourceid));
    }

    /**
     * Read one page of the chunks of a module or document source as they are stored in the vector store.
     *
     * Global documents are listed in the source management of every course, so their content can be read from there too.
     *
     * @param \context_course $coursecontext The context of the course whose sources are managed.
     * @param int $sourceid The source id.
     * @param int $page The page, starting at 1.
     * @param int $pagesize The number of chunks per page.
     * @return array The page, see {@see index_service::get_indexed_chunks()}.
     * @throws \invalid_parameter_exception If there is no such source in the course or as global document.
     */
    public function get_indexed_chunks(\context_course $coursecontext, int $sourceid, int $page, int $pagesize): array {
        $source = source::get_record(['id' => $sourceid]);
        if (
            $source === null
            || !in_array($source->get_sourcetype(), [source::TYPE_MODULE, source::TYPE_DOCUMENT], true)
            || !in_array($source->get_contextid(), [$coursecontext->id, SYSCONTEXTID], true)
        ) {
            throw new \invalid_parameter_exception('Source not found.');
        }
        return $this->indexservice->get_indexed_chunks($source, $page, $pagesize);
    }

    /**
     * Return the API representation of one document source.
     *
     * @param source $documentsource The document source.
     * @return array The document source with its index state.
     */
    public function get_document_item(source $documentsource): array {
        return [
            'id' => $documentsource->get_id(),
            'contextId' => $documentsource->get_contextid(),
            'name' => (string) $documentsource->get_name(),
            'description' => (string) $documentsource->get_description(),
            'content' => (string) $documentsource->get_content(),
            'enabled' => $documentsource->get_enabled(),
            'indexState' => $this->indexservice->get_state($documentsource)->to_array(),
        ];
    }

    /**
     * Build the rows of all modules of the course that have a content extractor, in course page order.
     *
     * @param \context_course $coursecontext The context of the course.
     * @return array{0: array[], 1: array<int, array{id: int, name: string}>} The module rows and, if the course format
     *     uses sections, the sections containing at least one row (empty otherwise).
     */
    private function get_module_rows(\context_course $coursecontext): array {
        $modinfo = get_fast_modinfo($coursecontext->instanceid);
        $cms = $modinfo->get_cms();
        if (empty($cms)) {
            return [[], []];
        }

        $cmids = array_map(static fn($cm): int => (int) $cm->id, $cms);
        $modulesources = source::get_records_by_cmids($cmids);
        $sourcebycmid = [];
        foreach ($modulesources as $modulesource) {
            $sourcebycmid[$modulesource->get_cmid()] = $modulesource;
        }
        $states = $this->indexservice->get_states($modulesources);

        $structure = $this->coursestructure->get_sections($modinfo);
        $usessections = $structure['usessections'];
        $rows = [];
        $sections = [];
        foreach ($structure['sections'] as $section) {
            $sectionhasrows = false;
            foreach ($section['cms'] as $cm) {
                if (!empty($cm->deletioninprogress)) {
                    continue;
                }
                if ($this->contentreader->get_extractor_class((string) $cm->modname) === null) {
                    continue;
                }
                $modulesource = $sourcebycmid[(int) $cm->id] ?? null;
                $rows[] = [
                    'cmId' => (int) $cm->id,
                    'modName' => (string) $cm->modname,
                    'modDisplayName' => $this->get_module_display_name((string) $cm->modname),
                    'iconUrl' => $cm->get_icon_url()->out(false),
                    'name' => format_string($cm->name, true, ['context' => $cm->context]),
                    // Modules without view page (e.g. text and media areas) have no url.
                    'url' => $cm->url?->out(false),
                    'sectionId' => $usessections ? $section['id'] : null,
                    'sourceId' => $modulesource ? $modulesource->get_id() : 0,
                    'enabled' => $modulesource ? $modulesource->get_enabled() : false,
                    'indexState' => $modulesource
                        ? $states[$modulesource->get_id()]->to_array()
                        : index_state::unmanaged()->to_array(),
                ];
                $sectionhasrows = true;
            }
            if ($usessections && $sectionhasrows) {
                $sections[] = ['id' => $section['id'], 'name' => $section['name']];
            }
        }

        return [$rows, $sections];
    }

    /**
     * Build the rows of the document sources of one context.
     *
     * @param int $contextid The context id.
     * @param bool $canedit Whether the current user may edit the documents.
     * @return array[] The document rows sorted by name.
     */
    private function get_document_rows(int $contextid, bool $canedit): array {
        $sources = array_filter(
            source::get_records_by_contextids([$contextid]),
            static fn(source $source): bool => $source->get_sourcetype() === source::TYPE_DOCUMENT
        );
        $states = $this->indexservice->get_states($sources);
        $rows = [];
        foreach ($sources as $documentsource) {
            $rows[] = [
                'id' => $documentsource->get_id(),
                'name' => (string) $documentsource->get_name(),
                'description' => (string) $documentsource->get_description(),
                'content' => (string) $documentsource->get_content(),
                'enabled' => $documentsource->get_enabled(),
                'indexState' => $states[$documentsource->get_id()]->to_array(),
                'canEdit' => $canedit,
            ];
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
     * Load a document source and require the permission to manage it from the course.
     *
     * @param \context_course $coursecontext The context of the course whose sources are managed.
     * @param int $sourceid The document source id.
     * @return source The document source.
     * @throws \invalid_parameter_exception If there is no document source with this id.
     */
    private function load_managed_document(\context_course $coursecontext, int $sourceid): source {
        return $this->load_managed_documents($coursecontext, [$sourceid])[0];
    }

    /**
     * Load document sources and require the permission to manage them from the course.
     *
     * @param \context_course $coursecontext The context of the course whose sources are managed.
     * @param int[] $sourceids The document source ids.
     * @return source[] The document sources, one per distinct id.
     * @throws \invalid_parameter_exception If there is no document source with one of the ids.
     */
    private function load_managed_documents(\context_course $coursecontext, array $sourceids): array {
        $sources = source::get_records_by_ids($sourceids);
        $documents = [];
        foreach (array_unique($sourceids) as $sourceid) {
            $source = $sources[$sourceid] ?? null;
            if ($source === null || $source->get_sourcetype() !== source::TYPE_DOCUMENT) {
                throw new \invalid_parameter_exception('Document source not found.');
            }
            $this->accessguard->require_document_manage_access($coursecontext, $source);
            $documents[] = $source;
        }
        return $documents;
    }

    /**
     * Resolve the context of a new document from its scope.
     *
     * @param \context_course $coursecontext The context of the course whose sources are managed.
     * @param string $scope One of the SCOPE_* constants.
     * @return int The context id.
     * @throws \invalid_parameter_exception If the scope is unknown.
     */
    private function resolve_document_contextid(\context_course $coursecontext, string $scope): int {
        if ($scope === self::SCOPE_COURSE) {
            return $coursecontext->id;
        }

        if ($scope === self::SCOPE_GLOBAL) {
            $this->accessguard->require_manage_global_sources();
            return SYSCONTEXTID;
        }

        throw new \invalid_parameter_exception('Unsupported document scope: ' . $scope);
    }

    /**
     * Find the sources of course modules of the course or create them (disabled).
     *
     * The names of existing sources are updated to the current names of the course modules.
     *
     * @param \context_course $coursecontext The context of the course the modules belong to.
     * @param int[] $cmids The course module ids.
     * @return source[] The module sources, one per distinct course module id.
     * @throws \moodle_exception If a course module does not belong to the course.
     */
    private function get_or_create_module_sources(\context_course $coursecontext, array $cmids): array {
        $modinfo = get_fast_modinfo($coursecontext->instanceid);
        $sourcebycmid = [];
        foreach (source::get_records_by_cmids($cmids) as $modulesource) {
            if ($modulesource->get_sourcetype() === source::TYPE_MODULE) {
                $sourcebycmid[$modulesource->get_cmid()] = $modulesource;
            }
        }

        $modulesources = [];
        foreach (array_unique($cmids) as $cmid) {
            $cm = $modinfo->get_cm($cmid);
            $modulesource = $sourcebycmid[$cmid] ?? null;
            if ($modulesource === null) {
                $modulesource = new source();
                $modulesource->set_sourcetype(source::TYPE_MODULE);
                $modulesource->set_cmid($cmid);
                $modulesource->set_enabled(false);
            }
            $modulesource->set_contextid($coursecontext->id);
            $modulesource->set_name((string) $cm->name);
            $modulesource->store();
            $modulesources[] = $modulesource;
        }
        return $modulesources;
    }

    /**
     * Resolve the localized name of a module type.
     *
     * @param string $modname The module type, e.g. 'page'.
     * @return string The localized name, the module type itself if the module has no name string.
     */
    private function get_module_display_name(string $modname): string {
        if (get_string_manager()->string_exists('modulename', $modname)) {
            return get_string('modulename', $modname);
        }
        return $modname;
    }
}

