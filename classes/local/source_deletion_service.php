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

use local_ai_content\task\delete_vectors_adhoc;
use local_ai_manager\base_vecstore;
use local_ai_manager\local\vecstore_factory;

/**
 * Service deleting sources and their vectors and releasing vector store instances.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class source_deletion_service {
    /** @var int Number of sources whose vectors are deleted with one vector store request. */
    public const DELETE_CHUNK_SIZE = 500;

    /**
     * Constructor.
     */
    public function __construct(
        /** @var vecstore_factory Factory of the vector store drivers. */
        private readonly vecstore_factory $vecstorefactory,
        /** @var \core\clock Clock for the modification timestamps. */
        private readonly \core\clock $clock,
        /** @var source_selection_store Store of the source selections of contexts. */
        private readonly source_selection_store $selectionstore,
        /** @var document_file_service Service managing the files of documents. */
        private readonly document_file_service $fileservice,
    ) {
    }

    /**
     * Count the sources depending on a vector store instance.
     *
     * @param int $vecstoreid The vector store instance id.
     * @return array{sources: int, externalsources: int} Number of indexed (module and document) and external sources.
     */
    public function get_vecstore_usage(int $vecstoreid): array {
        global $DB;

        $params = ['vecstoreid' => $vecstoreid, 'external' => source::TYPE_EXTERNAL];
        return [
            'sources' => $DB->count_records_select(
                'local_ai_content_sources',
                'vecstoreid = :vecstoreid AND sourcetype <> :external',
                $params
            ),
            'externalsources' => $DB->count_records_select(
                'local_ai_content_sources',
                'vecstoreid = :vecstoreid AND sourcetype = :external',
                $params
            ),
        ];
    }

    /**
     * Detach all indexed sources from a vector store instance and reset them to "not indexed".
     *
     * Called before a vector store instance is deleted or stops being the primary one. Queued indexing tasks of the
     * affected sources become no-ops. External sources are never indexed by us, so their vectors are never deleted.
     *
     * @param int $vecstoreid The vector store instance id.
     * @param bool $deletevectors Whether the vectors of the indexed sources are deleted from the instance.
     * @param bool $disableexternalsources Whether the external sources referencing the instance are disabled.
     */
    public function release_vecstore(int $vecstoreid, bool $deletevectors, bool $disableexternalsources): void {
        global $DB;

        $select = 'vecstoreid = :vecstoreid AND sourcetype <> :external';
        $params = ['vecstoreid' => $vecstoreid, 'external' => source::TYPE_EXTERNAL];

        // The indexes are deleted before the vectors: queued indexing tasks become no-ops and running ones do not store
        // their vectors afterwards, which would remain unnoticed in the vector store. The price: if deleting the vectors
        // fails, the sources stay bound to the instance but are "not indexed". Retrying deletes the vectors anyway, they are
        // selected by the binding to the instance. A transaction does not help, running tasks would not see the deleted
        // indexes before the commit and the locks would be held during the vector store requests.
        $DB->delete_records_select(
            'local_ai_content_index',
            "sourceid IN (SELECT id FROM {local_ai_content_sources} WHERE {$select})",
            $params
        );

        if ($deletevectors) {
            $this->delete_indexed_vectors($vecstoreid);
        }

        $now = $this->clock->time();
        $DB->execute(
            "UPDATE {local_ai_content_sources}
                SET vecstoreid = NULL, timemodified = :now
              WHERE {$select}",
            $params + ['now' => $now],
        );

        if ($disableexternalsources) {
            $DB->execute(
                'UPDATE {local_ai_content_sources}
                    SET enabled = 0, timemodified = :now
                  WHERE vecstoreid = :vecstoreid AND sourcetype = :external',
                $params + ['now' => $now],
            );
        }
    }

    /**
     * Delete one source, e.g. a document source deleted in the source management.
     *
     * @param source $source The source to delete.
     */
    public function delete_source(source $source): void {
        $this->delete_sources('id = :id', ['id' => $source->get_id()]);
    }

    /**
     * Delete the source of a course module, e.g. because the course module has been deleted.
     *
     * @param int $cmid The course module id.
     */
    public function delete_module_source(int $cmid): void {
        $this->delete_sources('cmid = :cmid AND sourcetype = :module', ['cmid' => $cmid, 'module' => source::TYPE_MODULE]);
    }

    /**
     * Delete all sources attached to a context, e.g. because the context is about to be deleted.
     *
     * @param int $contextid The Moodle context id.
     */
    public function delete_sources_in_context(int $contextid): void {
        $this->delete_sources('contextid = :contextid', ['contextid' => $contextid]);
    }

    /**
     * Delete the content sources of a course whose contents have been removed, e.g. before a restore deleting them.
     *
     * Deletes the course documents and module sources of the course and the selection of the course context. External
     * sources attached to the course have been registered by an administrator, they are only deleted with the course.
     *
     * @param int $coursecontextid The context id of the course.
     */
    public function delete_course_content_sources(int $coursecontextid): void {
        global $DB;

        [$typesql, $params] = $DB->get_in_or_equal([source::TYPE_DOCUMENT, source::TYPE_MODULE], SQL_PARAMS_NAMED, 'type');
        $this->delete_sources("contextid = :contextid AND sourcetype {$typesql}", $params + ['contextid' => $coursecontextid]);
        $this->selectionstore->delete_for_context($coursecontextid);
    }

    /**
     * Delete all vectors we have written to vector stores, e.g. because the plugin is uninstalled.
     *
     * Deletes all indexes first, so running indexing tasks do not store their vectors afterwards. Then runs the queued
     * vector deletions, because the plugin's adhoc tasks are dropped on uninstall, and deletes the vectors of all indexed
     * sources synchronously. External sources are never indexed by us, so their vectors are never deleted. A failing
     * vector store does not stop the deletion from the other vector stores, its error is returned.
     *
     * @return array<int, string> Error messages of the vector stores whose vectors could not be deleted, keyed by instance id.
     */
    public function delete_all_vectors(): array {
        global $DB;

        $DB->delete_records('local_ai_content_index');

        $errors = [];
        foreach (\core\task\manager::get_adhoc_tasks(delete_vectors_adhoc::class) as $task) {
            $data = $task->get_custom_data();
            $this->try_delete($errors, $data->vecstoreid, fn() => $this->delete_vectors($data->vecstoreid, $data->sourceids));
        }

        $vecstoreids = $DB->get_fieldset_select(
            'local_ai_content_sources',
            'DISTINCT vecstoreid',
            'vecstoreid IS NOT NULL AND sourcetype <> :external',
            ['external' => source::TYPE_EXTERNAL],
        );
        foreach ($vecstoreids as $vecstoreid) {
            $vecstoreid = (int) $vecstoreid;
            $this->try_delete($errors, $vecstoreid, fn() => $this->delete_indexed_vectors($vecstoreid));
        }
        return $errors;
    }


    /**
     * Run a vector deletion and record the error of the vector store instead of throwing it.
     *
     * @param array<int, string> $errors Error messages keyed by vector store instance id, the first error per instance is kept.
     * @param int $vecstoreid The vector store instance id.
     * @param callable $deletion The vector deletion.
     */
    private function try_delete(array &$errors, int $vecstoreid, callable $deletion): void {
        try {
            $deletion();
        } catch (\Exception $e) {
            // The vector store is an external system which may be unreachable or misconfigured.
            $errors[$vecstoreid] ??= $e->getMessage();
        }
    }

    /**
     * Delete the vectors of the given sources from a vector store instance.
     *
     * @param int $vecstoreid The vector store instance id.
     * @param int[] $sourceids The source ids.
     */
    public function delete_vectors(int $vecstoreid, array $sourceids): void {
        // The instance may have been deleted meanwhile, then there is no vector store left to delete from.
        if (!$this->vecstorefactory->instance_exists($vecstoreid)) {
            return;
        }
        $this->delete_from_vecstore($this->vecstorefactory->get_vecstore_by_id($vecstoreid), $sourceids);
    }

    /**
     * Delete the vectors of the given sources from a vector store.
     *
     * @param base_vecstore $vecstore The vector store.
     * @param int[] $sourceids The source ids.
     * @param ?string $model The embedding model whose vectors are deleted, null for the vectors of all embedding models.
     * @throws \moodle_exception If the vector store reports an error.
     */
    public function delete_from_vecstore(base_vecstore $vecstore, array $sourceids, ?string $model = null): void {
        if (empty($sourceids)) {
            return;
        }
        $response = $vecstore->delete_embeddings($model, ...$sourceids);
        if ($response->get_code() !== 200) {
            throw new \moodle_exception(
                'error_deleteembeddingsfailed',
                'local_ai_content',
                '',
                $response->get_errormessage(),
                $response->get_debuginfo()
            );
        }
    }

    /**
     * Delete the vectors of all indexed sources bound to a vector store instance, one request per chunk of sources.
     *
     * @param int $vecstoreid The vector store instance id.
     * @throws \moodle_exception If the vector store reports an error.
     */
    private function delete_indexed_vectors(int $vecstoreid): void {
        global $DB;

        $vecstore = $this->vecstorefactory->get_vecstore_by_id($vecstoreid);
        $sourceids = [];
        $records = $DB->get_recordset_select(
            'local_ai_content_sources',
            'vecstoreid = :vecstoreid AND sourcetype <> :external',
            ['vecstoreid' => $vecstoreid, 'external' => source::TYPE_EXTERNAL],
            'id',
            'id',
        );
        foreach ($records as $record) {
            $sourceids[] = (int) $record->id;
            if (count($sourceids) === self::DELETE_CHUNK_SIZE) {
                $this->delete_from_vecstore($vecstore, $sourceids);
                $sourceids = [];
            }
        }
        $records->close();
        $this->delete_from_vecstore($vecstore, $sourceids);
    }

    /**
     * Delete sources together with their context selections and files and queue the deletion of their vectors.
     *
     * The vectors are deleted by adhoc tasks, so an unreachable vector store neither blocks nor breaks the deletion of
     * courses or course modules. Queued indexing tasks of the deleted sources become no-ops. External sources are never
     * indexed by us, so their vectors are never deleted.
     *
     * @param string $select SQL condition on local_ai_content_sources.
     * @param array $params Named parameters of the condition.
     */
    private function delete_sources(string $select, array $params): void {
        global $DB;

        $sourceidsbyvecstore = [];
        $documentcontextids = [];
        $records = $DB->get_recordset_select(
            'local_ai_content_sources',
            $select,
            $params,
            'id',
            'id, contextid, sourcetype, vecstoreid',
        );
        foreach ($records as $record) {
            if ($record->sourcetype === source::TYPE_DOCUMENT) {
                $documentcontextids[(int) $record->id] = (int) $record->contextid;
            }
            // External vectors are not ours, sources not bound to a vector store have no vectors.
            if ($record->sourcetype === source::TYPE_EXTERNAL || $record->vecstoreid === null) {
                continue;
            }
            $sourceidsbyvecstore[(int) $record->vecstoreid][] = (int) $record->id;
        }
        $records->close();

        $transaction = $DB->start_delegated_transaction();
        foreach ($sourceidsbyvecstore as $vecstoreid => $sourceids) {
            foreach (array_chunk($sourceids, self::DELETE_CHUNK_SIZE) as $chunk) {
                \core\task\manager::queue_adhoc_task(delete_vectors_adhoc::instance($vecstoreid, $chunk));
            }
        }
        $sourcesubselect = "sourceid IN (SELECT id FROM {local_ai_content_sources} WHERE {$select})";
        $DB->delete_records_select('local_ai_content_selection', $sourcesubselect, $params);
        $DB->delete_records_select('local_ai_content_index', $sourcesubselect, $params);
        $DB->delete_records_select('local_ai_content_sources', $select, $params);
        $this->fileservice->delete_files($documentcontextids);
        $transaction->allow_commit();
    }
}
