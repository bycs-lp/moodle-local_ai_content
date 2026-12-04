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

use core\exception\not_found_exception;
use local_ai_content\exception\validation_failed_exception;
use local_ai_content\task\check_source_changes_adhoc;
use local_ai_content\task\delete_vectors_adhoc;
use local_ai_content\task\index_source_adhoc;
use local_ai_manager\ai_manager_utils;
use local_ai_manager\local\vecstore_factory;

/**
 * Service controlling the indexing lifecycle of a source.
 *
 * A source is indexed with the embedding model of the user starting the indexing, who also pays for the embedding requests.
 * Users with another embedding model can add an index for their model (see {@see model_index}). Every operation returns the
 * resulting {@see index_state} so that callers never have to derive the status themselves.
 *
 * @package    local_ai_content
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class index_service {
    /** @var string Name of the purpose creating the embeddings. */
    private const PURPOSE_EMBEDDING = 'embedding';

    /** @var string Reason why indexing is not available: the tenant has no primary vector store. */
    public const UNAVAILABLE_NOVECSTORE = 'novecstore';

    /** @var string Reason why indexing is not available: the purpose "embedding" is not available for the current user. */
    public const UNAVAILABLE_NOEMBEDDING = 'noembedding';

    /**
     * Constructor.
     */
    public function __construct(
        /** @var access_guard Enforces the access rules for the current user. */
        private readonly access_guard $accessguard,
        /** @var embedding_model_resolver Resolver of the embedding model of the current user. */
        private readonly embedding_model_resolver $modelresolver,
        /** @var source_content_reader Reader of the indexable content of sources. */
        private readonly source_content_reader $contentreader,
        /** @var vecstore_factory Factory of the vector store drivers. */
        private readonly vecstore_factory $vecstorefactory,
        /** @var \core\clock Clock for the modification timestamps. */
        private readonly \core\clock $clock,
        /** @var index_status_service Service deriving the indexing states of sources. */
        private readonly index_status_service $statusservice,
        /** @var source_deletion_service Service deleting the vectors of sources. */
        private readonly source_deletion_service $deletionservice,
    ) {
    }

    /**
     * Whether the current user can index sources in the given context.
     *
     * @param int $contextid The context id the sources are managed in.
     * @return bool True if sources can be indexed.
     */
    public function is_indexing_available(int $contextid): bool {
        return $this->get_indexing_unavailable_reason($contextid) === null;
    }

    /**
     * Returns why the current user cannot index sources in the given context.
     *
     * Indexing needs a primary vector store of the tenant and the purpose "embedding" being available for the current user
     * (assigned AI tool, not restricted, request limit not reached).
     *
     * @param int $contextid The context id the sources are managed in.
     * @return ?string One of the UNAVAILABLE_* constants, null if sources can be indexed.
     */
    public function get_indexing_unavailable_reason(int $contextid): ?string {
        global $USER;

        if ($this->vecstorefactory->find_primary_instance() === null) {
            return self::UNAVAILABLE_NOVECSTORE;
        }
        $aiconfig = ai_manager_utils::get_ai_config($USER, $contextid, null, [self::PURPOSE_EMBEDDING]);
        if ($aiconfig['availability']['available'] !== ai_manager_utils::AVAILABILITY_AVAILABLE) {
            return self::UNAVAILABLE_NOEMBEDDING;
        }
        foreach ($aiconfig['purposes'] as $purposeconfig) {
            if ($purposeconfig['purpose'] === self::PURPOSE_EMBEDDING) {
                return $purposeconfig['available'] === ai_manager_utils::AVAILABILITY_AVAILABLE
                    ? null
                    : self::UNAVAILABLE_NOEMBEDDING;
            }
        }
        // The purpose subplugin is not installed.
        return self::UNAVAILABLE_NOEMBEDDING;
    }

    /**
     * Index sources with the embedding model of the current user, enforcing management access.
     *
     * Adds or restarts the index for the embedding model of the current user, see {@see self::start()}. The access to all
     * sources is checked before any indexing is queued, and either all or none of them are queued.
     *
     * @param int[] $sourceids The source record ids.
     * @return index_state[] The resulting states, one per source.
     * @throws not_found_exception If a source does not exist.
     * @throws validation_failed_exception If a source is disabled.
     */
    public function start_by_ids(array $sourceids): array {
        global $DB;

        $sources = source::get_records_by_ids($sourceids);
        $missingids = array_diff($sourceids, array_keys($sources));
        if (!empty($missingids)) {
            throw new not_found_exception('source', (string) reset($missingids));
        }
        \context_helper::preload_contexts_by_id(
            array_unique(array_map(static fn(source $source): int => $source->get_contextid(), $sources))
        );
        foreach ($sources as $source) {
            $this->accessguard->require_manage_access_for_source($source);
        }
        foreach ($sources as $source) {
            if (!$source->get_enabled()) {
                // Only shared sources can be indexed.
                throw new validation_failed_exception('sourceIds', validation_failed_exception::CODE_INVALID);
            }
        }

        $transaction = $DB->start_delegated_transaction();
        $states = $this->start_sources($sources);
        $transaction->allow_commit();
        return array_values($states);
    }

    /**
     * Queue an indexing task for one source with the embedding model of the current user.
     *
     * See {@see self::start_sources()}.
     *
     * @param source $source The source to index.
     * @return index_state The resulting state.
     * @throws \invalid_parameter_exception If the source is disabled.
     * @throws \moodle_exception If the current user has no embedding model or the tenant has no primary vector store.
     */
    public function start(source $source): index_state {
        return $this->start_sources([$source])[$source->get_id()];
    }

    /**
     * Queue an indexing task for each of the given sources with the embedding model of the current user.
     *
     * The vectors of a source are always stored in the current primary vector store. A source not bound to it yet (not
     * indexed so far or indexed in a former primary vector store) is bound to it: its vectors in the former vector store are
     * deleted and the indexes of all embedding models are reset, so only the index of the current user is created again.
     * Otherwise the indexes of other embedding models are kept. The sources are stored.
     *
     * @param source[] $sources The sources to index.
     * @return index_state[] The resulting states indexed by source id.
     * @throws \invalid_parameter_exception If a source is disabled.
     * @throws \moodle_exception If the current user has no embedding model or the tenant has no primary vector store.
     */
    public function start_sources(array $sources): array {
        global $DB, $USER;

        foreach ($sources as $source) {
            if (!$source->get_enabled()) {
                throw new \invalid_parameter_exception('Source must be enabled before indexing can be started.');
            }
        }
        if (empty($sources)) {
            return [];
        }
        $model = $this->modelresolver->get_current_model();
        if ($model === null) {
            throw new \moodle_exception('error_noembeddingmodel', 'local_ai_content');
        }
        $primaryid = $this->vecstorefactory->get_primary_instance()->get_id();

        // The tasks must not see the indexes before they are bound to their task.
        $transaction = $DB->start_delegated_transaction();
        $indexes = model_index::get_for_sources(array_map(static fn(source $source): int => $source->get_id(), $sources));
        foreach ($sources as $source) {
            $index = $indexes[$source->get_id()][$model] ?? null;
            $formervecstoreid = $source->get_vecstoreid();
            if ($formervecstoreid !== $primaryid) {
                if ($formervecstoreid !== null) {
                    // Deleted by a task, so an unreachable former vector store does not block the indexing.
                    \core\task\manager::queue_adhoc_task(delete_vectors_adhoc::instance($formervecstoreid, [$source->get_id()]));
                    $DB->delete_records('local_ai_content_index', ['sourceid' => $source->get_id()]);
                    $index = null;
                }
                $source->set_vecstoreid($primaryid);
            }
            $source->store();

            $task = new index_source_adhoc();
            $task->set_custom_data(['sourceid' => $source->get_id(), 'embeddingmodel' => $model]);
            $task->set_userid((int) $USER->id);
            $taskid = \core\task\manager::queue_adhoc_task($task);
            $task->set_id($taskid);
            $task->initialise_stored_progress();

            $index ??= model_index::create($source->get_id(), $model);
            $index->set_status(model_index::STATUS_QUEUED);
            $index->set_taskid($taskid);
            $index->set_error(null);
            $index->set_debuginfo(null);
            $index->set_usermodified((int) $USER->id);
            $index->store();
        }
        $transaction->allow_commit();

        return $this->statusservice->get_states($sources);
    }

    /**
     * Remove all vectors of one source from its vector store and reset its indexing state.
     *
     * See {@see self::stop_sources()}.
     *
     * @param source $source The source to stop indexing for.
     * @return index_state The resulting state.
     */
    public function stop(source $source): index_state {
        return $this->stop_sources([$source])[$source->get_id()];
    }

    /**
     * Remove all vectors of the given sources from their vector stores and reset their indexing states.
     *
     * The vectors are deleted with one request per vector store (in chunks). Deleting the indexes makes any queued indexing
     * task for these sources a no-op. The sources are unbound from their vector store and stored, so indexing them again
     * uses the then primary vector store.
     *
     * @param source[] $sources The sources to stop indexing for.
     * @return index_state[] The resulting states indexed by source id.
     */
    public function stop_sources(array $sources): array {
        global $DB;

        if (empty($sources)) {
            return [];
        }
        $sourceidsbyvecstore = [];
        foreach ($sources as $source) {
            if ($source->get_vecstoreid()) {
                $sourceidsbyvecstore[$source->get_vecstoreid()][] = $source->get_id();
            }
        }
        foreach ($sourceidsbyvecstore as $vecstoreid => $sourceids) {
            $vecstore = $this->vecstorefactory->get_vecstore_by_id($vecstoreid);
            foreach (array_chunk($sourceids, source_deletion_service::DELETE_CHUNK_SIZE) as $chunk) {
                $this->deletionservice->delete_from_vecstore($vecstore, $chunk);
            }
        }
        $DB->delete_records_list(
            'local_ai_content_index',
            'sourceid',
            array_map(static fn(source $source): int => $source->get_id(), $sources)
        );

        foreach ($sources as $source) {
            $source->set_vecstoreid(null);
            $source->store();
        }

        return $this->statusservice->get_states($sources);
    }

    /**
     * Re-index a source after its content has changed.
     *
     * The current user can only re-index with their own embedding model. Indexes of other embedding models are outdated
     * now and get deleted, they have to be created again by users with these embedding models.
     *
     * @param source $source The changed source.
     * @return index_state The resulting state.
     */
    public function reindex_changed_source(source $source): index_state {
        global $DB;

        $currentmodel = $this->modelresolver->get_current_model();
        foreach (model_index::get_for_sources([$source->get_id()])[$source->get_id()] ?? [] as $model => $index) {
            if ($model === $currentmodel) {
                continue;
            }
            $this->delete_embeddings($source, $model);
            $DB->delete_records('local_ai_content_index', ['id' => $index->get_id()]);
        }

        return $this->start($source);
    }

    /**
     * Queue the check for content changes of the source of an updated course module.
     *
     * Only queues the check if the module has a source with a completed index, so updates of other modules stay cheap.
     * The check runs as the user who changed the module.
     *
     * @param int $cmid The id of the updated course module.
     * @param int $userid The user who changed the module, 0 if unknown (the check then runs as the cron user).
     */
    public function queue_module_change_check(int $cmid, int $userid): void {
        global $DB;

        $sourceid = $DB->get_field_sql(
            'SELECT s.id
               FROM {local_ai_content_sources} s
              WHERE s.cmid = :cmid AND s.sourcetype = :module
                    AND EXISTS (SELECT 1 FROM {local_ai_content_index} i WHERE i.sourceid = s.id AND i.status = :indexed)',
            ['cmid' => $cmid, 'module' => source::TYPE_MODULE, 'indexed' => model_index::STATUS_INDEXED],
            IGNORE_MULTIPLE
        );
        if ($sourceid) {
            \core\task\manager::queue_adhoc_task(check_source_changes_adhoc::instance((int) $sourceid, $userid), true);
        }
    }

    /**
     * Mark the indexes of a source as outdated whose indexed content differs from the current content of the source.
     *
     * Only completed indexes are compared: queued and running indexes read the current content anyway, failed ones have no
     * vectors. Outdated indexes stay searchable until a source manager re-indexes them with their embedding model.
     *
     * @param int $sourceid The source record id.
     */
    public function check_source_changes(int $sourceid): void {
        global $DB;

        $source = source::get_record(['id' => $sourceid]);
        // The source may have been deleted since the check has been queued. Stopping the indexing deletes the indexes.
        if ($source === null) {
            return;
        }
        $indexes = array_filter(
            model_index::get_for_sources([$sourceid])[$sourceid] ?? [],
            static fn(model_index $index): bool => $index->get_status() === model_index::STATUS_INDEXED
        );
        if (empty($indexes)) {
            return;
        }

        $contenthash = $this->contentreader->get_content_hash($source);
        $now = $this->clock->time();
        foreach ($indexes as $index) {
            if ($index->get_contenthash() === $contenthash) {
                continue;
            }
            // Conditional update, so an indexing run started meanwhile is not overwritten.
            $DB->execute(
                'UPDATE {local_ai_content_index}
                    SET status = :outdated, timemodified = :now
                  WHERE id = :id AND status = :indexed',
                [
                    'outdated' => model_index::STATUS_OUTDATED,
                    'now' => $now,
                    'id' => $index->get_id(),
                    'indexed' => model_index::STATUS_INDEXED,
                ],
            );
        }
    }

    /**
     * Read one page of the chunks of a source as they are stored in the vector store.
     *
     * Reads the index of the embedding model of the current user if it is searchable, otherwise any searchable index, see
     * {@see self::get_preview_index()}. The overlap of each chunk with its predecessor is removed, so the contents of
     * consecutive chunks joined result in exactly the text that can be found.
     *
     * @param source $source The source.
     * @param int $page The page, starting at 1.
     * @param int $pagesize The number of chunks per page.
     * @return array{items: array{chunk: int, content: string}[], pagination: array{page: int, pageSize: int, totalItems: int}}
     *     The chunks of the page in content order, their number starting at 1, and the pagination of all chunks.
     * @throws \moodle_exception If the source has no searchable index or the vector store reports an error.
     */
    public function get_indexed_chunks(source $source, int $page, int $pagesize): array {
        $index = self::get_preview_index(
            model_index::get_for_sources([$source->get_id()])[$source->get_id()] ?? [],
            $this->modelresolver->get_current_model(),
        );
        if ($index === null || !$source->get_vecstoreid()) {
            throw new \moodle_exception('preview_notsearchable', 'local_ai_content');
        }

        // The last chunk of the previous page is read as well, so the overlap of the first chunk of the page is removed.
        $first = ($page - 1) * $pagesize + 1;
        $response = $this->vecstorefactory->get_vecstore_by_id($source->get_vecstoreid())->get_document(
            $index->get_embeddingmodel(),
            $source->get_id(),
            chunk_payload::chunk_filter(range(max(1, $first - 1), $first + $pagesize - 1)),
        );
        if ($response->get_code() !== 200) {
            throw new \moodle_exception(
                'error_readembeddingsfailed',
                'local_ai_content',
                '',
                $response->get_errormessage(),
                $response->get_debuginfo()
            );
        }

        $chunks = [];
        $maxchunks = 0;
        foreach ($response->get_queryresponse()->get_matches() as $record) {
            $payload = chunk_payload::from_record($record);
            $chunks[$payload->get_chunk()] = $record->get_content();
            $maxchunks = $payload->get_maxchunks();
        }
        ksort($chunks);

        $items = [];
        foreach ($chunks as $number => $content) {
            if ($number >= $first) {
                $items[] = [
                    'chunk' => $number,
                    'content' => $this->contentreader->remove_overlap($chunks[$number - 1] ?? null, $content),
                ];
            }
        }

        return [
            'items' => $items,
            'pagination' => ['page' => $page, 'pageSize' => $pagesize, 'totalItems' => $maxchunks],
        ];
    }

    /**
     * Choose the index the preview of a source reads its content from.
     *
     * @param model_index[] $indexes The indexes of the source, indexed by embedding model name.
     * @param ?string $currentmodel The embedding model of the current user, null if the user has none.
     * @return ?model_index The searchable index of the current model, otherwise the first searchable one, null if there
     *     is none.
     */
    private static function get_preview_index(array $indexes, ?string $currentmodel): ?model_index {
        $searchable = array_filter($indexes, static fn(model_index $index): bool => $index->is_searchable());
        return $searchable[$currentmodel ?? ''] ?? (reset($searchable) ?: null);
    }

    /**
     * Delete the vectors of one source from the vector store it is bound to.
     *
     * Only needs the vector store, not the embedding purpose, so it also works if no embedding tool is configured.
     * Deleting is idempotent: if the source is not bound to a vector store or its collections or vectors are already
     * gone, there is nothing to delete. A deleted vector store instance unbinds its sources beforehand.
     *
     * @param source $source The source whose vectors are deleted.
     * @param ?string $model The embedding model whose vectors are deleted, null for the vectors of all embedding models.
     */
    private function delete_embeddings(source $source, ?string $model): void {
        $vecstoreid = $source->get_vecstoreid();
        if (!$vecstoreid) {
            return;
        }

        $this->deletionservice->delete_from_vecstore(
            $this->vecstorefactory->get_vecstore_by_id($vecstoreid),
            [$source->get_id()],
            $model
        );
    }
}
