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

namespace local_ai_content\local\backup;

use local_ai_content\local\source;
use local_ai_content\local\source_access;
use local_ai_content\local\source_citation;
use local_ai_content\local\source_selection_service;
use local_ai_content\local\source_selection_store;

/**
 * Service restoring the sources and source selections of a backup.
 *
 * Sources of the backed up course (course documents) and activities (module sources) are restored as copies, which are
 * never indexed. All other sources a selection refers to are only kept as references to the existing sources of this site.
 *
 * Obtain it via dependency injection.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class restore_source_service {
    /** @var string Name of the restore setting whether sources and selections are restored. */
    public const SETTING_SOURCES = 'local_ai_content_sources';

    /**
     * @var string Name of the hidden restore setting whether references to sources of courses are kept, otherwise only
     *     references to global sources are kept.
     */
    public const SETTING_COURSEREFERENCES = 'local_ai_content_coursereferences';

    /** @var array<string, array<string, int[]>> Ids of reusable documents by definition hash, per restore id. */
    private array $reusabledocuments = [];

    /**
     * Constructor.
     *
     * @param source_access $sourceaccess Checks whether a user may retrieve from a source.
     * @param source_selection_service $selectionservice Service deciding which sources can be selected.
     * @param source_selection_store $selectionstore Store of the source selections of contexts.
     */
    public function __construct(
        /** @var source_access Checks whether a user may retrieve from a source. */
        private readonly source_access $sourceaccess,
        /** @var source_selection_service Service deciding which sources can be selected. */
        private readonly source_selection_service $selectionservice,
        /** @var source_selection_store Store of the source selections of contexts. */
        private readonly source_selection_store $selectionstore,
    ) {
    }

    /**
     * Restore a course document.
     *
     * When restoring into an existing course, a document of the course with the same definition (name, description,
     * content and citation) is reused instead of creating a copy. Every existing document is reused at most once per
     * restore, so identical documents of the backup do not collapse into one.
     *
     * @param string $restoreid The id of the restore, documents are only reused once per restore.
     * @param int $coursecontextid The context id of the target course.
     * @param \stdClass $data The backed up document.
     * @param int $usermodified The user who modified the restored document, see {@see resolve_usermodified()}.
     * @param bool $reuse Whether identical documents of the target course are reused.
     * @return int The id of the restored or reused document.
     */
    public function restore_document(string $restoreid, int $coursecontextid, \stdClass $data, int $usermodified,
            bool $reuse): int {
        if ($reuse) {
            if (!isset($this->reusabledocuments[$restoreid])) {
                $this->reusabledocuments[$restoreid] = $this->get_document_ids_by_hash($coursecontextid);
            }
            $hash = $this->get_definition_hash($data->name, $data->description, $data->content, $data->citation);
            if (!empty($this->reusabledocuments[$restoreid][$hash])) {
                return array_shift($this->reusabledocuments[$restoreid][$hash]);
            }
        }

        $document = $this->build_source($coursecontextid, source::TYPE_DOCUMENT, $data, $usermodified);
        $document->set_content($data->content);
        $document->store();
        return $document->get_id();
    }

    /**
     * Restore the source of a restored course module.
     *
     * Like every module source, it is attached to the context of the course of the module.
     *
     * @param int $coursecontextid The context id of the target course.
     * @param int $cmid The id of the restored course module.
     * @param \stdClass $data The backed up module source.
     * @param int $usermodified The user who modified the restored source, see {@see resolve_usermodified()}.
     * @return int The id of the restored source.
     */
    public function restore_module_source(int $coursecontextid, int $cmid, \stdClass $data, int $usermodified): int {
        $modulesource = $this->build_source($coursecontextid, source::TYPE_MODULE, $data, $usermodified);
        $modulesource->set_cmid($cmid);
        $modulesource->store();
        return $modulesource->get_id();
    }

    /**
     * Restore the selection of a context.
     *
     * Restored copies are selected by their new id. All other sources are only kept as references if the backup has been
     * created on this site and the source still exists, is selectable and accessible for the restoring user. Without
     * course references only references to global sources (system context) are kept. Both keep their backed up mode.
     * Contexts already having a selection (e.g. existing contexts on import) keep it.
     *
     * @param int $contextid The id of the restored context.
     * @param array<int, string> $modes The backed up selection modes indexed by the old source id.
     * @param array<int, int> $mappedids The ids of the restored copies indexed by the old source id.
     * @param bool $samesite Whether the backup has been created on this site.
     * @param bool $coursereferences Whether references to sources of courses are kept.
     * @param int $userid The restoring user.
     */
    public function restore_selection(int $contextid, array $modes, array $mappedids, bool $samesite, bool $coursereferences,
            int $userid): void {
        if (!empty($this->selectionstore->get_modes_for_context($contextid))) {
            return;
        }

        $validmodes = [source_selection_store::MODE_SEARCH, source_selection_store::MODE_FULL];
        $modes = array_filter($modes, static fn(string $mode): bool => in_array($mode, $validmodes, true));
        $selection = [];
        $referencemodes = [];
        foreach ($modes as $oldsourceid => $mode) {
            if (isset($mappedids[$oldsourceid])) {
                $selection[$mappedids[$oldsourceid]] = $mode;
            } else {
                $referencemodes[$oldsourceid] = $mode;
            }
        }

        // Ids of another site may belong to unrelated sources of this site.
        if ($samesite) {
            foreach (source::get_records_by_ids(array_keys($referencemodes)) as $sourceid => $reference) {
                if ($this->is_kept_reference($reference, $coursereferences, $userid)) {
                    $selection[$sourceid] = $referencemodes[$sourceid];
                }
            }
        }

        if (!empty($selection)) {
            $this->selectionstore->set_selection_for_context($contextid, $selection);
        }
    }

    /**
     * Resolve the user who modified a restored source.
     *
     * @param int $olduserid The user id stored in the backup.
     * @param ?int $mappeduserid The id of the user restored with the backup, null if users are not restored.
     * @param bool $samesite Whether the backup has been created on this site.
     * @param int $restorerid The restoring user.
     * @return int The mapped user, otherwise the original user if the backup is from this site and the user still exists,
     *     otherwise the restoring user.
     */
    public function resolve_usermodified(int $olduserid, ?int $mappeduserid, bool $samesite, int $restorerid): int {
        global $DB;

        if ($mappeduserid !== null) {
            return $mappeduserid;
        }
        if ($samesite && $DB->record_exists('user', ['id' => $olduserid, 'deleted' => 0])) {
            return $olduserid;
        }
        return $restorerid;
    }

    /**
     * Whether a reference to an existing source is kept in a restored selection.
     *
     * @param source $source The referenced source.
     * @param bool $coursereferences Whether references to sources of courses are kept.
     * @param int $userid The restoring user.
     * @return bool True if the reference is kept.
     */
    private function is_kept_reference(source $source, bool $coursereferences, int $userid): bool {
        if (!$coursereferences && $source->get_contextid() !== \core\context\system::instance()->id) {
            return false;
        }
        return $this->selectionservice->is_selectable($source) && $this->sourceaccess->can_access_source($source, $userid);
    }

    /**
     * Build a new, not indexed source from its backed up fields.
     *
     * @param int $contextid The context id of the source.
     * @param string $sourcetype One of the source::TYPE_* constants.
     * @param \stdClass $data The backed up source.
     * @param int $usermodified The user who modified the source.
     * @return source The source, not stored yet.
     */
    private function build_source(int $contextid, string $sourcetype, \stdClass $data, int $usermodified): source {
        $source = new source();
        $source->set_contextid($contextid);
        $source->set_sourcetype($sourcetype);
        $source->set_name($data->name);
        $source->set_description($data->description);
        $source->set_citation(source_citation::from_json($data->citation));
        $source->set_enabled(!empty($data->enabled));
        $source->set_contentlength($data->contentlength === null ? null : (int) $data->contentlength);
        $source->set_usermodified($usermodified);
        $source->set_timecreated((int) $data->timecreated);
        return $source;
    }

    /**
     * Return the ids of the documents of a context grouped by their definition hash.
     *
     * @param int $contextid The context id.
     * @return array<string, int[]> The document ids indexed by definition hash, in ascending order.
     */
    private function get_document_ids_by_hash(int $contextid): array {
        $documents = array_filter(
            source::get_records_by_contextids([$contextid]),
            static fn(source $source): bool => $source->get_sourcetype() === source::TYPE_DOCUMENT,
        );
        usort($documents, static fn(source $a, source $b): int => $a->get_id() <=> $b->get_id());

        $ids = [];
        foreach ($documents as $document) {
            $hash = $this->get_definition_hash($document->get_name(), $document->get_description(), $document->get_content(),
                $document->get_citation()?->to_json());
            $ids[$hash][] = $document->get_id();
        }
        return $ids;
    }

    /**
     * Return the hash of the definition of a document, which identifies identical documents.
     *
     * @param ?string $name The name.
     * @param ?string $description The description.
     * @param ?string $content The content.
     * @param ?string $citation The citation as JSON.
     * @return string The SHA-256 hash.
     */
    private function get_definition_hash(?string $name, ?string $description, ?string $content, ?string $citation): string {
        // The citation is normalised, as an empty citation may be stored as null or empty string.
        $citation = source_citation::from_json($citation)?->to_json() ?? '';
        return hash('sha256', json_encode([(string) $name, (string) $description, (string) $content, $citation],
            JSON_THROW_ON_ERROR));
    }
}





