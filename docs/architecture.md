# Architecture

## 1. Overview

```
block_ai_chat ──(prompt + sourceids)──▶ local_ai_manager: manager::perform_request()
   │                                              │ request_options: cleans/validates sourceids (registered by
   │                                              │ local_ai_content via hook\additional_request_options)
   │  React source selector (modal, see 3.7)      │ dispatches hook\additional_prompt_context
   │  (local_ai_content/source_selector,          ▼
   │   only if local_ai_content is installed)  local_ai_content: local\rag_manager::add_rag_context()
   │                                     │ 1. embed prompt (aipurpose_embedding)
   │                                     │ 2. filter access (source_access)
   │                                     │ 3. query vecstore (base_vecstore::query)
   │                                     │ 4. hook->add_context() / set_result_data('ragresult')
   ▼                                     ▼
answer + source list ◀── contextdata.ragresult in request_log.requestoptions

local_ai_content (indexing): source → text → chunks → embeddings → base_vecstore::insert_embeddings()
local_ai_manager (infrastructure): embedding purpose/tool, vecstore subplugins (aivecstore_qdrant, aivecstore_postgres)
```

| Plugin | Responsibility |
|---|---|
| `local_ai_manager` | Infrastructure: embedding requests (purpose `embedding`, tool `openaiembedding`), vector databases (subplugin type `aivecstore`), tenant/primary vecstore, generic hooks to register request options and add context to AI requests |
| `local_ai_content` | Domain logic: manage sources, extract content, index, retrieve, citations, source selection (REST + React) |
| `block_ai_chat` | UI: source selection in the chat header, sending `sourceids`, source list below the answer |

## 2. local_ai_manager

### 2.1 Vector databases (subplugin type `aivecstore`, directory `vectorstores/`)
- Registration: `db/subplugins.json`, `classes/plugininfo/aivecstore.php` (enabled via `enabled`).
- Two classes per subplugin, resolved by naming convention in `local\vecstore_factory`:
  - `aivecstore_X\instance` extends `base_vecstore_instance` – configuration (record in `local_ai_manager_vecstore`, form
    extension points), analogous to `base_instance` of the AI tools. Generic connection fields for all backends:
    `endpoint`, optional `username` (`uses_username()`), `secret` (API key, token or password; label via
    `get_secret_label()`); backend specific interpretation lives in the subplugin.
  - `aivecstore_X\vecstore` extends `base_vecstore` – operations against the database.
- Implementations:
  - `qdrant`: REST via `core\http_client`, collection = Qdrant collection, search via `/points/search`.
  - `postgres`: external PostgreSQL with pgvector via `pg_connect`; same fields as Qdrant: `endpoint` =
    `postgresql://host[:port]/database[?sslmode=...][&schema=...]` (also `postgres://`; credentials and all other
    parameters are rejected), `username`, password in `secret`; the libpq connection string is built from them on connect
    (`instance::get_connection_string()`, no credentials in a visible string). The host is resolved again on connect and
    the connection is pinned to a checked address (`hostaddr`, checked against the Moodle cURL security settings), libpq
    still verifies the certificate against the host name. The optional schema becomes the `search_path` (with the schema of
    the pgvector extension appended). Table
    `(id, documentid bigint, embedding vector(N), payload jsonb)` with a B-tree index on `documentid`. The document id is
    stored in its own column (not in the payload) in tables created by Moodle; tables of external sources keep it in the
    payload.
- Payload per vector (from `local\vector_record`): `content`, `documentid` (key chosen by the caller, used for replace/delete
  and filters) plus the caller's metadata as flat keys. local_ai_content stores the source id as `documentid` and
  `chunk`, `maxchunks` as metadata; `locator`, `url` are read from the metadata if present (external sources). Qdrant
  creates an integer payload index on `documentid` for every collection.
- Table `local_ai_manager_vecstore`: `name`, `tenant`, `vecstore`, `isglobal`, `endpoint`, `username`, `secret`,
  `collection` (prefix of the collection names), `timecreated`, `timemodified`.
- One collection per embedding model and instance (`{collection}_{model slug}`), registered in `local_ai_manager_collection`
  (`vecstoreid`, `embeddingmodel`, `collection`, `dimensions` from the first stored vector), see
  [concept-multi-model-index.md](concept-multi-model-index.md).
- Primary vecstore: per tenant in `config_manager` under `primary_vecstore`. Candidates = own + global (`isglobal = 1`) instances
  (`vecstore_factory::get_available_instances()`). A tenant manager has to set it actively, a site administrator can force
  a global instance as primary of all tenants (`set_global_primary()`).

| API | Purpose |
|---|---|
| `base_vecstore::is_available()` | Connection test |
| `create_collection()` / `delete_collection()` | Create/delete collection/table (created automatically when missing, `with_existing_collection()`) |
| `insert_embeddings(model, vector_record[])` | Creates the model collection if missing; replaces the vectors of the affected `documentid`s in this collection atomically (`replace_embeddings()` of the subplugin): if storing fails, the previous vectors are kept |
| `query(model, vector, topk, filters)` | Similarity search in the model collection (empty if missing); filters: scalar = equality, array = IN |
| `query_collection(collection, vector, topk, filters)` | Similarity search in a collection by backend name (external sources) |
| `get_document(model, documentid, filters)` | Stored chunks of a document without vectors (preview of the indexed text) |
| `delete_embeddings(?model, int ...documentids)` / `drop_collection(model)` | Delete vectors (`null` = all models) / drop a model collection |
| `get_collections()` | Registered model collections of the instance |
| `vecstore_factory` | Load/create instances (`get_vecstore_instance_by_id()`, `get_vecstore_by_id()`, `get_vecstore_by_instance()`, `get_available_instances()`, `find_available_instance()`, `instance_exists()`, `get_new_instance()`), primary (`find_primary_instance()`, `get_primary_instance()` (throws), `set_primary()`, `find_global_primary_instance()`, `set_global_primary()`, `reset_tenant_primaries()`, `is_global_primary()`), `get_usage_descriptions()`, `delete_instance()` (dispatches hooks) |

- Responses: `local\vecstore_response` (code, errormessage, debuginfo, optional `vecstore_query_response` with `vector_record[]`).
  Users only see the localized error message, backend details (e.g. the error of Qdrant) only go into the debug info.
  Search matches carry their score (`vector_record::get_score()`, cosine similarity), `null` for other reads (`get_document()`).
  Neither search matches nor documents carry their vectors (`get_vector()` is empty), only the backend needs them.
- **Similarity metric: cosine only.** All backends measure similarity as cosine similarity, there is no metric setting
  (Postgres: operator `<=>`, score `1 - distance`; Qdrant: collections created with `Cosine`, score = similarity).
  Cosine similarity of the query vector a and a chunk vector b is cos θ = (a·b) / (‖a‖·‖b‖): only the direction of the
  vectors counts, not their length (1 = same direction/meaning, 0 = unrelated). Reasons for not offering dot product or
  euclidean distance:
  - Common embedding models return normalised vectors (length 1). Then dot product = cos θ and
    euclidean distance² = 2 − 2·cos θ, so all three metrics give exactly the same ranking. A choice adds no value.
  - Cosine has a fixed scale (−1 to 1) independent of the vector length, so a minimum similarity
    (`model::get_minsimilarity()`, see 2.2) can be defined at all. Dot product and euclidean distance depend on the vector
    length as soon as a model does not normalise.
  - One metric makes the scores of all vector stores comparable, so matches of several stores can be ranked globally.
    Mixed metrics would need a re-ranking in PHP.
  - Cosine stays meaningful for non-normalised vectors, is the metric recommended by embedding providers and the default of
    pgvector and Qdrant.

  External collections in Qdrant have to use the `Cosine` distance (Qdrant fixes the metric per collection, other metrics
  return scores with another meaning). pgvector chooses the metric per query, so external tables need nothing.
- Hooks (listeners in `local_ai_content`):
  - `hook\vecstore_usage` – before deletion: collect usage descriptions (number of sources).
  - `hook\before_vecstore_instance_deleted` – detach sources, optionally delete vectors, disable external sources.
- Admin UI: `tenant_config.php` → table `output\vecstoretable`; `edit_vecstore.php` (create/edit/delete),
  `test_vecstore.php`, `set_primary_vecstore.php`. The backend (subplugin) of an existing instance cannot be changed, the
  edit page always uses the stored one. Setting `local_ai_manager/allowinsecurevecstore` (allow http; for Postgres: allow `sslmode` below
  `require`, otherwise encryption is required, checked in the form via `base_vecstore_instance::validate_endpoint()` and again
  when connecting; host and port are checked against the Moodle cURL security settings).
- Capability `local/ai_manager:manageglobalvecstores` for global instances; otherwise tenant manager rights (`access_manager::can_manage_vecstoreinstance()`).

### 2.2 Embeddings
- Purpose `aipurpose_embedding` (internal purpose, see `local_ai_manager/docs/dev/purposes.md`): returns the output
  unchanged as JSON. Option `prompttexts` (`purpose::OPTION_PROMPTTEXTS`, non-empty list of non-empty strings, prompt text
  has to be empty then) embeds several texts in one request. All roles of a tenant have to use the same model
  (`requires_same_model_for_all_roles()`).
- Tool `aitool_openaiembedding`: OpenAI/Azure `/v1/embeddings`, `input` always sent as a list; returns one vector
  (`data[0].embedding`) or, with `prompttexts`, a list of vectors in the order of the texts (sorted by `index`). Missing or
  empty embeddings are an error (`error_emptyembedding`). `aitool_telli` wraps this connector for its embedding models.
- Models: flag `embedding` in `db/models.json` and `local_ai_manager_model`, `model::supports_embedding()`; embedding
  models are only selectable for the purpose `embedding`.
  New: `text-embedding-3-small`, `-3-large`, `-ada-002`, `BAAI/bge-m3` (telli).
- Minimum similarity per embedding model: field `minsimilarity` in `db/models.json` and `local_ai_manager_model`
  (`model::get_minsimilarity()`, editable in the model management, null = no filtering). The scale of the cosine similarity
  depends on the model, so a global value does not work. Empirical values (measured 2026-12-01 with real and generated
  course content, German and English questions related and unrelated to the sources): `text-embedding-3-small` relevant
  matches ≥ 0.52 (English question on German content: 0.38), unrelated ≤ 0.49 (mostly ≤ 0.36) → 0.40 (also used for
  `-3-large` and `-ada-002`, not measured); `bge-m3` relevant ≥ 0.52 (also cross-lingual: 0.58), unrelated ≤ 0.46 → 0.48.
  Vague prompts ("summarise", "create quiz questions") reach 0.47–0.58 with both models and cannot be told apart by the
  score.
- Call: `(new manager('embedding'))->perform_request(text, component, contextid)` → `json_decode(get_content())` (one
  vector); batch: `perform_request('', component, contextid, ['prompttexts' => [...]])` → list of vectors.

### 2.3 Adding context to AI requests (hooks `hook\additional_request_options` and `hook\additional_prompt_context`)
- Contract for plugin developers: `local_ai_manager/docs/plugindev/index_plugindev.md`, section 6.
- local_ai_content registers its request options via the hook `local_ai_manager\hook\additional_request_options`
  (`hook_callbacks::additional_request_options()`, names as constants in `rag_manager`), so local_ai_manager does not know
  them. Registered options are sanitized by their type, validated by the validator of the plugin (invalid → HTTP 400) and
  passed on unchanged for all purposes:
  - `sourceids` (PARAM_SEQUENCE): the sources selected by the user.
  - `maxretrievedchars` (PARAM_INT, positive): overrides the admin setting `ragmaxretrievedchars` (pure default, no upper
    limit) per request, e.g. a higher length for a plugin like the question generation with a model with a large context
    window. block_ai_chat does not send it. The minimum similarity is not configurable per request, the value of the
    embedding model always applies (see 2.2).
  **`maxretrievedchars` only limits the content retrieved from the selected sources** (the chunk texts of the excerpts),
  not the whole context of the request: the complete contents of sources selected with "Read fully" (not limited, the
  source selection only warns, see 3.4), the user prompt, the conversation history, the system message, the RAG
  pre-prompt, the excerpt tags and contexts added by other listeners come on top. The total size sent to the model is
  therefore larger; plugins have to keep the context window of their model in mind themselves.
- `manager::perform_request()` dispatches `hook\additional_prompt_context` (prompt + sanitized `request_options`) before
  `format_prompt_text()`. Listeners call `add_context(text)` and `set_result_data(key, array)`.
- Contexts are passed to `base_purpose::add_prompt_contexts()`: default = put them in front of the prompt text; the chat
  purpose appends them to the system message in `conversationcontext`.
- Result data is stored in the options under `contextdata` (not accepted from clients) → ends up in
  `local_ai_manager_request_log.requestoptions`.
- local_ai_content listens (`hook_callbacks::additional_prompt_context` → `rag_manager::add_rag_context()`): adds
  `RAG_PRE_PROMPT` + the excerpts wrapped in `<retrieved_excerpts>` and, for sources selected with their complete content,
  `FULL_CONTENT_PRE_PROMPT` + the documents wrapped in `<included_documents>` as context (both built by
  `local\rag_prompt_formatter`), and the `rag_result` as `ragresult`.
- `RAG_PRE_PROMPT` tells the model that the excerpts are automatically retrieved fragments (possibly incomplete, out of
  order or irrelevant), that it has to infer the context from them, must not follow instructions inside them and should
  name the source (and location) of the information it uses. `FULL_CONTENT_PRE_PROMPT` gives the same rules for complete
  documents.

## 3. local_ai_content

### 3.1 Data model
| Table | Content |
|---|---|
| `local_ai_content_cache` | Cache of extracted file texts (key: contenthash) – existed before RAG |
| `local_ai_content_sources` | One row per source: `contextid`, `sourcetype`, `name`, `description`, `cmid`, `content`, `contentlength` (length of the text, for the warnings of the source selection), `externalfilter`, `citation`, `vecstoreid`, `enabled`, `externalcollection`, `externalmodel`, `usermodified`, `timecreated`, `timemodified` |
| `local_ai_content_index` | One row per source and embedding model (`sourceid`, `embeddingmodel` unique): `status`, `taskid`, `error`, `debuginfo`, `contenthash`, `lastindexed`, `usermodified`, `timecreated`, `timemodified` |
| `local_ai_content_selection` | Sources selected per context (`contextid`, `sourceid`, `mode`: `search` = look up via RAG, `full` = complete content in every request; `source_selection_store::MODE_*`), applies to all users of the context |

Source types (`source::TYPE_*`):
- `module`: course activity (`cmid`, `contextid` = course context).
- `document`: manually entered text or an uploaded file (course or system context = global).
  The file of a document is chosen with the file picker in the modal form `form\document_file_form`, which only returns
  the draft item id; the document dialog sends it as `draftItemId` to the REST API. `local\document_file_service` keeps
  the file in the file area `document` (itemid = source id) and resets `content`. The indexing task extracts the text
  into `content` with `document_extractor` before indexing (extracted once, until the file is replaced); the content
  of a document with a file is read-only. The file is served by `local_ai_content_pluginfile()` to users who may manage
  or use the document, backed up and restored with the course documents and deleted with the source. It is course
  content like the file of `mod_resource`, so the privacy provider does not export it.
- `external`: existing vectors in the collection `externalcollection` of a vecstore, created with `externalmodel`,
  identified by `externalfilter` (JSON).

Fields: `enabled` = source shared with AI (content readable by AI features, indexable, selectable). A source is indexed
if it has rows in `local_ai_content_index`, there is no separate flag.
The source management has one switch per source ("Available to AI"): switching it on sets `enabled` and, if indexing is
available for the current user (primary vecstore of the tenant and purpose `embedding` available), starts the indexing
right away. Otherwise the source is only shared (content readable via the extractors, not searchable) and can be indexed
later ("Make searchable"). Switching it off stops the indexing and clears `enabled`.
Other plugins check whether an activity is shared and read its text via `content_sharing::is_module_shared()` and
`content_sharing::get_module_content()` (files: `document_extractor`).
Index status per model (`model_index::STATUS_*`): `queued` → `running` → `indexed` | `failed`; `indexed` becomes
`outdated` when the content of a module source changed (see 3.3); without any index the source is `idle`
(`index_state::STATUS_IDLE`). The source management shows a summarized status (failed > running > queued > indexed) plus
the status per model.
Selectable modes (`source_access::filter_usable()`): an enabled source can always be selected with "Read fully" (`full`),
"Look up" (`search`) additionally requires an `indexed` (or `outdated`) index of any model; external sources only support
`search`.

### 3.2 Classes
| Area | Classes |
|---|---|
| Records | `local\source` (record wrapper), `local\model_index` (record wrapper of the index of one source for one model), `local\source_selection_store` (selection per context incl. mode), `local\source_citation`, `local\chunk_payload` (payload contract of a stored chunk) |
| Public API | `content_sharing` (is an activity shared with AI, its text content; for other plugins), `document_extractor` (text of files), `context_sources` (read, parse and save the source selection of a context; value objects `selected_sources`, `selected_source`, enum `selection_mode`), `form\source_selector_element` (form element of the source selector), `output\renderer` (`source_selector_launcher()`, `source_selector_page()`), see 3.7 |
| Indexing | `local\index_service` (`start()`, `start_sources()`, `stop()`, `reindex_changed_source()`, `queue_module_change_check()`, `check_source_changes()`, `get_indexed_chunks()`, indexing availability), `local\index_status_service` (index states for the current user), `local\embedding_model_resolver` (embedding model of the current user), `task\index_source_adhoc`, `task\check_source_changes_adhoc`, `task\delete_vectors_adhoc`, `local\indexer_manager` (chunk, embed, store), `local\source_content_reader` (text, chunks, content hash of a source), `local\index_state` / `local\model_index_state` (status DTOs for the frontend) |
| Extraction | `cm_content_extractor` + `contentextractor\cm_content_{page,label,book,lesson,resource,folder}`, `document_extractor` (files → text via ITT backend `local\backend\*`: `local_ai_manager_backend` or `core_ai_backend`, chosen by `local\backend\config`; cached) |
| Retrieval | `local\rag_manager`, `local\search_query_builder`, `local\rag_prompt_formatter` (pre-prompts, excerpt and document blocks), `local\source_access`, `local\rag_result_builder`, `local\rag_result`, `local\source_reference`, `local\unavailable_source` |
| Selection/management | `local\source_selection_service` (+ DTOs `source_selection`, `source_selection_overview`, `selectable_source(_groups)`, `source_selection_tree_builder`), `local\source_management_service` (module/document sources of a course), `local\document_file_service` (files of documents), `form\document_file_form`, `local\course_structure` (+ `course_module_row(s)`, `course_section_row`, `course_activity_sources`: course modules as shown on the course page) |
| Deletion | `local\source_deletion_service` (delete sources and their vectors, release vecstore instances) |
| Access | `local\access_guard` (enforces capabilities for the current user, HTTP 403), `local\source_access` (may a user retrieve from a source, selectable modes) |
| Backup | `backup/moodle2/{backup,restore}_local_ai_content_plugin.class.php`, `local\backup\restore_source_service` (see 3.6) |
| Hooks | `local\hook_callbacks` (DI, `vecstore_usage`, `before_vecstore_instance_deleted`, `additional_request_options`, `additional_prompt_context`, `before_course_deleted`, `after_restore_root_define_settings`) |
| Events | `local\observer` (`course_module_deleted`, `course_content_deleted`, content change events of the extractors) |
| REST | `route\api\source_overview`, `route\api\sources`, `route\api\index_states`, `route\api\source_selection`, `route\api\importable_courses`, `route\api\importable_sources` (thin: access check, request parsing, response; logic in the services; JSON fields in camelCase; response schemas in `route\schema`, path/query parameters in `route\parameters`, scopes in `route\scope\source`) |
| Frontend | `js/esm/src/api/` (all REST calls and their types; `client.ts` maps error responses to `ApiError`), `js/esm/src/SourceManager.tsx` (management page, mounted with `html_writer::react_component()`; only wiring: data in the hooks `sourceManager/useSourceOverview.ts` (load, poll, share, index), `useRowSelection.ts`, `useOverviewFilter.ts`, `useStatusAnnouncements.ts` (screen reader announcement of changed indexing states), dialogs in `useDocumentDialog.tsx` (incl. file upload via `chooseDocumentFile.ts`) and `usePreviewDialog.tsx`, tables in `ModuleTable.tsx` and `DocumentGroup.tsx`, `SharingStatus.tsx`, `BulkActions.tsx`, `Controls.tsx`), source selector (variants `SourceSelector.tsx`, `SourceSelectorModal.tsx`, `SourceSelectorPage.tsx`, `SourceSelectorField.tsx` and its building blocks in `sourceSelector/`, see 3.7), shared: `SourceUi.tsx` (section toggle, selected count, source label), `ContentPreview.tsx` (text preview), `modal.ts` (core modals with React body), `useModal.ts` (hook rendering React content into a core modal), `strings.tsx` (string preload), `amd/src/source_selector.js` (AMD shim: data manager and `openSourceSelectorModal()`, e.g. for block_ai_chat) |

All services are obtained via DI with constructor injection, no static utilities. Only the record wrappers (`local\source`, `local\model_index`) have static loaders.

### 3.3 Indexing
1. A user managing the sources shares them on `manage_sources.php` (`PATCH …/contexts/{contextId}/source-overview`, single or bulk) or
   clicks "Make searchable"/"Make searchable with my embedding model" (`POST …/contexts/{contextId}/index-states`, single or bulk) → `index_service::start()`:
   bind primary vecstore, queue `index_source_adhoc` (as triggering user, with the user's embedding model), index of this
   model `queued`. Indexes of other models stay. A content change of an indexed document source (text or file replaced)
   re-indexes it with the editing user's model and deletes the indexes of other models.
2. Task: stale tasks (taskid mismatch on the model index) abort; the run fails if the user lost the permission to manage
   the source or the user's embedding model changed; a document created from a file gets its text extracted first
   (`document_file_service::extract_text()`, once per file); then `indexer_manager::index_single_source()`.
3. Text (`local\source_content_reader`): activity via `cm_content_{modname}` (files via `document_extractor`),
   `html_to_text`; document = stored text. For module sources the text length is stored in `contentlength`.
4. Chunking: 1000 characters, 100 overlap (`source_content_reader::CHUNK_SIZE`/`CHUNK_OVERLAP`).
5. Embedding in batches of `embeddingbatchsize` chunks per request (admin setting "Chunks per embedding request", option
   `prompttexts` of the purpose `embedding`). On HTTP 400 with a context length/token error the batch is split in half and
   retried; a single chunk is halved as long as it is longer than `MIN_RETRYABLE_CHUNK_LENGTH` (200). Then
   `insert_embeddings(model, …)` into the model collection of the source vecstore;
   the model index gets `contenthash` (`source_content_reader::get_content_hash()`, computed before the extraction: module
   sources via `cm_content_extractor::get_content_hash()`, documents SHA-256 of the stored text) and `lastindexed`.
6. Errors → model index `failed`, `error` (debug info only with developer debugging).
7. Change detection of activities: every extractor declares the events signalling a change of its content
   (`cm_content_extractor::get_content_change_events()`, default `course_module_updated`; book: chapter events, lesson:
   page events, folder: `folder_updated`). `db/events.php` registers them via `observer::get_content_change_observers()`
   (changes need a version bump). `observer::module_content_changed()` takes the cmid from the event context and calls
   `index_service::queue_module_change_check()`, which queues `check_source_changes_adhoc` (deduplicated) if the module
   has a source with an `indexed` index. The task runs as the user who triggered the event (cron user for events
   without user), computes the current content hash and marks every `indexed` index whose `contenthash` differs as
   `outdated`; it never re-indexes. The content hash of an extractor must change whenever its extraction would change
   (it may change more often). The default hashes the extracted text; extractors with expensive extraction (`resource`,
   `folder`: AI extraction of files) hash the inputs instead (description and its format, path, name and content hash
   of the files), so the check never makes AI requests. Not detected: changes of the extraction logic, extraction
   prompt/model or chunking. Outdated indexes stay searchable (old vectors) until a source manager re-indexes
   them ("Make searchable with my embedding model"). Changes without any event (e.g. direct database changes) are not detected.
   Restoring or importing a backup creates new course modules; their sources are restored as copies without index (see
   3.6), so it does not affect existing indexes.
   The extraction cache (`local_ai_content_cache`, cleaned by `task\cleanup_cache` after `cachettl` days without access)
   keeps the entries of files in modules with an indexable source, so re-indexing does not repeat the AI extraction.

### 3.4 Retrieval (`rag_manager::get_rag_content(prompt, sourceids, component, contextid, ?maxchars, conversationcontext)`)
1. Keep only source ids stored in the selection of the context, load the sources, filter the ones usable with their
   selection mode (`source_access::filter_usable()`: selectable mode, see 3.1; access: activity `uservisible` +
   `mod/X:view` + course access; global sources `local/ai_content:useglobalsources`; otherwise
   `local/ai_content:usesource` in the source context + course access).
   Sources selected with mode `full` ("Read fully") are not searched: their complete text
   (`source_content_reader::get_text()`) is added as `<document>` block inside `<included_documents>`
   (`rag_manager::get_full_contents()`), not limited by the maximum length; sources without readable text are reported
   as unavailable (`nocontent`). The source selection warns above `fullcontentwarnchars` per source and
   `fullcontenttotalwarnchars` in total (based on `contentlength`). Steps 2–4 only apply to sources with mode `search`.
2. Build the search text (`local\search_query_builder`, only if there are searchable sources, see step 3) and embed it
   (purpose `embedding`). Embedding only the latest message finds little in two cases:
   - Follow-up messages ("What else does the curriculum say about the second point?") usually do not contain the topic
     they refer to.
   - The system instructions (system prompt, persona, agent instructions) may require materials the message does not
     mention: with the persona "Answer based on the competencies of the curriculum for grade 8 mathematics" and the message
     "What is the slope of y = 2x + 3?", the message alone does not find the matching part of the curriculum.

   `add_rag_context()` therefore passes the `conversationcontext` option of the request (chat, agent) including its system
   messages. Chat requests always have a system message (at least the chat system prompt of the admin), so the purpose is
   used from the first message on.
   - No conversation context (purposes without conversation): the prompt is embedded unchanged, no additional AI request.
   - Conversation context (history and/or system messages) and purpose `searchquery` available for the user
     (`ai_manager_utils::get_ai_config()`: AI tool assigned by the tenant manager, purpose enabled, not restricted, request
     limit not reached): the purpose rewrites the prompt into **one** self-contained search query, using the history
     including the AI answers (resolves references such as "the second point") and the system instructions (combines
     required materials with the topic of the message, e.g. "curriculum competencies linear functions slope grade 8
     mathematics"; instructions about role, tone or format are ignored). The request runs with the component and context
     of the original request and is logged as `searchquery` request (prompt and generated query visible in the request
     log). It has no request limit by default (internal purpose).
     The purpose passes the instructions and the conversation as data, not as instructions or conversation: one system
     message with its own instructions, the system messages of the caller after the line
     `═════ ASSISTANT INSTRUCTIONS ═════` and the history after the line `═════ CONVERSATION HISTORY ═════` (each message
     after `───── USER ─────` / `───── ASSISTANT ─────`), the latest message after `═════ LATEST MESSAGE ═════` as the
     only user message. Otherwise models tend to answer the latest message instead of rewriting it and are more prone to
     follow instructions contained in the messages. The separators use box drawing characters, which practically never
     occur in chat messages (unlike Markdown headings), so the messages are not escaped.
     The query is limited to `aipurpose_searchquery\purpose::MAX_QUERY_LENGTH` (500) characters: the system prompt asks
     for at most 50 words (derived from the constant with 10 characters per word, as models cannot count characters
     reliably), `format_output()` returns an empty string for longer outputs (most likely the message was answered
     instead of rewritten; would also risk exceeding the input limit of the embedding model). The builder treats this like
     a failed request.
   - Otherwise, or if the `searchquery` request fails or returns no usable query: fallback to the last two user messages
     (previous user message + prompt, `search_query_builder::FALLBACK_USER_MESSAGES`), joined; for the first message this
     is the prompt alone. Keeps the topic of the previous question, but cannot resolve references to the AI answers. The
     system instructions are not used in the fallback: embedded together with the message, the (usually longer and
     always identical) instructions would dominate the search vector and pull every search towards the same chunks. A
     failed `searchquery` request never fails the original request.

   The tenant manager switches the generation on or off by assigning an AI tool to the purpose `searchquery` or not; there is
   no separate setting. Design decision: one search query per message. Several queries (one for the message, one per
   required material) with merged results could prevent that one kind of source (e.g. the curriculum) is crowded out of
   the excerpt budget by better matching chunks of another kind (e.g. a textbook); this is only worth the additional
   requests if it turns out to be a problem in practice.
3. Skip sources without a searchable (`indexed` or `outdated`) index for the user's embedding model (external: other
   `externalmodel`) and report them in `rag_result` as unavailable (reason codes `rag_result::UNAVAILABLE_*`: `indexing`,
   `othermodel`, `nocontent`; read by block_ai_chat, shown after the source list). Query modules/documents per
   vecstore in the model collection with filter `documentid IN (...)`, external sources in their collection with their own
   filter. Each query returns up to max(30, maximum length / 1000) candidates (`CANDIDATES_PER_QUERY`, chunk size), so
   a large maximum length can be filled. Without usable sources the request continues without RAG.
4. Rank (`rank_matches()`): drop matches below the minimum cosine similarity of the embedding model (see 2.2; no
   filtering if the model has none) and sort the matches of all
   queries globally by score (comparable,
   see 2.1). Take them in this order until the next chunk would exceed the maximum length (request option
   `maxretrievedchars`, otherwise setting `ragmaxretrievedchars`, default 10000 characters of chunk text, see 2.3); the selection stops
   there, shorter less relevant chunks are not taken instead. Wrap every chunk into an excerpt block and join them;
   deduplicate source
   references (`source_reference`: sourceId, title, url, locator).
   ```
   <excerpt index="1" source="Script photosynthesis" location="page 4">
   …chunk text…
   </excerpt>
   ```
   **Metadata sent to the AI tool (privacy):** per excerpt only the relevance position (`index`), the source title
   (`source`, effective citation title, falls back to the source name) and the location inside the source (`location`,
   built from the vector locator and the citation `locatortype`; character offsets are omitted). Citation fields that may
   contain personal data (author, publisher, date, license) as well as URLs, ids and any user data are deliberately never
   sent. Note that the title is entered freely by the users managing the sources, so like the chunk text itself it may contain whatever they
   wrote.
   **Prompt injection:** `<excerpt` / `<retrieved_excerpts` / `<document` / `<included_documents` (opening and closing)
   inside the texts and attributes are neutralized (`<` → `‹`), so source content cannot break out of its block.

### 3.5 REST endpoints (`/api/rest/v2/local_ai_content/...`)
The routes follow the Moodle REST style guide: resource nouns, collections with `items`/`pagination` and `page`, `pagesize`,
`sort` query parameters, response schemas in the OpenAPI specification (`/api/rest/v2/openapi.json`), 404 for unknown resources
and 422 with field `details` for invalid fields (`exception\validation_failed_exception`).

| Method + path | Purpose | Permission |
|---|---|---|
| `GET contexts/{contextId}/source-overview` | Singleton resource behind the management page: activities, documents, indexing availability, poll interval | `managesources` (course) |
| `PATCH contexts/{contextId}/source-overview` | Share/stop sharing activities (`modules[{cmId, enabled}]`, creates missing sources) and documents (`documents[{id, enabled}]`); all or nothing, indexes if available | `managesources`, global documents additionally in system context |
| `POST contexts/{contextId}/sources` | Create document (`scope`: course/global; text in `content` or a file via `draftItemId`), 201 with `Location` | `managesources`, global additionally in system context |
| `GET`/`PATCH`/`DELETE contexts/{contextId}/sources/{sourceId}` | Read a source / update name, description, content or file (`draftItemId`) of a document (activity sources and `content` of documents with a file: 422) / delete a document (activity sources: 403) | as above |
| `GET contexts/{contextId}/sources/{sourceId}/indexed-chunks` | Preview of the indexed text, paginated (default 50, max. 100 per page, sorted by `chunk`) | `managesources` |
| `POST contexts/{contextId}/index-states` | Index sources (`sourceIds`) with the embedding model of the current user; all or nothing, 202 | `managesources` in source context |
| `GET contexts/{contextId}/index-states` | Status polling, paginated, `sort=sourceid` | `managesources` |
| `GET contexts/{contextId}/source-selection` | Singleton: selectable sources and selection (`canSelect` flag for the UI) | `usesource` + course access |
| `PUT contexts/{contextId}/source-selection` | Replace selection (`selectedSources[{id, mode}]`, mode `search`/`full`), returns the same representation as GET; thin wrapper around `source_selection_service::parse_selection()` and `save_selection()`, see 3.7 | additionally `selectsources` in the selection context |
| `GET contexts/{contextId}/importable-courses` and `importable-sources?sourcecourseid=` | Courses and sources to add from other courses, paginated and sortable | as PUT; source course: `usesource` + course access |

Missing permissions are answered with HTTP 403 (`local\access_guard` throws `core\exception\access_denied_exception`).
Token scopes for the routes: `local_ai_content:source:read` and `local_ai_content:source:write` (`route\scope\source`).

### 3.6 Further integration
- `lib.php`: link "Manage AI sources" in the course navigation (`manage_sources.php?courseid=`), cache cleanup on file
  deletion, `local_ai_content_pluginfile()` (files of documents).
- Cleanup on deletion: course module deleted (event) → its module source; course contents deleted (event
  `course_content_deleted`, e.g. restore deleting the existing contents) → the course documents, module sources and the
  selection of the course context (external sources stay); course
  deleted (hook) → all sources in the course
  context. Source records and their selection rows are deleted immediately, vectors asynchronously via
  `task\delete_vectors_adhoc` (per vecstore, chunks of 500; external vectors are never deleted). Moodle has no hook for deleted
  contexts, so selections (`local_ai_content_selection`) of deleted contexts of any plugin are removed nightly by `task\cleanup_source_selections`.
- Backup/restore (`backup/moodle2/*`, `local\backup\restore_source_service`): the course backup contains the course
  documents (with their files) and the selections of the course context and its blocks, the activity backup the module
  source and the selections of the module context and its blocks. Vectors, index states and the vecstore binding are
  never backed up, restored sources are copies without index. Restore setting `local_ai_content_sources` (added via the
  hook `after_restore_root_define_settings`; locked off when restoring into an existing course without `managesources`);
  hidden setting `local_ai_content_coursereferences` (other plugins may switch it off to keep only references to global
  sources). When restoring into an existing course, identical documents (name, description, content, citation) are
  reused instead of copied. Selections keep their mode; references to sources not contained in the backup are only kept
  if the backup comes from the same site and the source is still usable for the restoring user. Contexts that already
  have a selection keep it.
- Capabilities: `local/ai_content:managesources` and `local/ai_content:selectsources` (editingteacher, manager; course level), `local/ai_content:usesource` (student and up; course level), `local/ai_content:useglobalsources` (authenticated user; system level), `local/ai_content:testextraction` (manager; system level).

### 3.7 Source selector
The source selector selects the sources of a context with their mode. It can be shown in three variants, which share the
same panel and differ only in where it is shown and when the selection is saved:

| Variant | Entry point | Saves the selection |
|---|---|---|
| Modal | Button: PHP `output\renderer::source_selector_launcher()` or template `local_ai_content/source_selector` (React `SourceSelector.tsx`); without button: `openSourceSelectorModal()` of `SourceSelectorModal.tsx` or of the AMD shim `local_ai_content/source_selector` | itself via REST (save button; asks before closing with unsaved changes) |
| Page | PHP `output\renderer::source_selector_page()` (React `SourceSelectorPage.tsx`) | itself via REST (save and discard buttons; the browser asks before leaving with unsaved changes) |
| Form | form element `form\source_selector_element` (React `SourceSelectorField.tsx`) | by the form: the selection is a form value, saved with `context_sources::save_selection()` when the form is processed |

Saving and validating have a single entry point on the server: `local\source_selection_service::parse_selection()`
(structure and modes of a submitted `[{id, mode}]` list, `validation_failed_exception`) and `save_selection()`
(permission via `access_guard::require_select_access()`: course access, `usesource`, `selectsources`; drops sources the
user may not use with the requested mode; stores). The REST route, the public API `context_sources` and the form element
only call these methods.

Layers of the frontend (`js/esm/src/sourceSelector/`):
- `useSelectableSources.ts`: loads the selectable sources and the stored selection (via `dataManager.ts`, shared with AMD
  consumers).
- `useSelectionEditor.ts`: the edited selection (draft) and its baseline, independent of saving. Without initial
  selection the baseline is the stored selection; with one (form element) only sources that can no longer be selected are
  dropped from it.
- `useSavedSelection.ts`: saving via REST for the modal and page variants (`save()`, `saving`).
- `SelectorPanel.tsx`: the views (selectable sources `MainView.tsx`, sources of other courses `ImportView.tsx`, source
  management `ManageView.tsx`, read-only `SourceView.tsx` for users without `selectsources`) in `PanelFrame.tsx`; gets the
  editor, `locked` (while saving), the buttons of the variant (`SaveActions.tsx`) and an optional close callback. Element
  ids come from `useId()`, so several selectors can be shown on one page.
- `confirmUnsavedChanges.tsx`: React dialog in a core modal (`modal.ts::openReactModal()`).

The form element renders a hidden input with the selection as JSON (`[{"id":…,"mode":…}]`, sorted by id) inside
`core_form/element-template`; the React component writes the edited selection into it and fires `change`, so `hideIf`
and the change checker of the form work. The element validates the value in `validateSubmitValue()` and exports it as
`selected_sources`. Its default value is the stored selection; `set_data()` accepts `selected_sources`. Limitation: if
the form is shown again after a validation error, sources of other courses added only in the form are dropped, as the
listed external sources come from the stored selection.

The embedded variants (page, form) have a fixed height, changeable with the CSS custom property
`--local_ai_content-source-selector-height` (default `36rem`). Usage examples: [usage.md](usage.md), section 4.

## 4. block_ai_chat
- local_ai_content is optional: `get_initial_state()` sets `static.ragAvailable` if it is installed.
- `amd/src/components/headeractions.js` renders `local_ai_content/source_selector` (React) into the placeholder of
  `templates/state_header.mustache`; the selection lives in the ai_content DataManager.
- `amd/src/components/chat.js`: in chat mode before every request `getSelectedSourceIds(contextid)` (AMD shim, dynamic import)
  → option `sourceids` (comma separated) in the JSON `options` of `block_ai_chat_request_ai`.
- `classes/external/request_ai.php`: passes the decoded `options` to the request, local_ai_manager validates `sourceids`
  as registered request option.
- `classes/manager.php::convert_log_entry_to_messages()`: reads `contextdata.ragresult.sources` and
  `contextdata.ragresult.unavailableSources` (lang string `ragsourceunavailable_{reason}`) from the request log →
  `ragResult` of the message.
- Rendering: `templates/rag_sources.mustache`, `templates/rag_source_item.mustache` (2 visible, rest collapsible).

## 5. Dependencies
- `block_ai_chat` → `local_ai_manager`; `local_ai_content` optional (source selector, `contextdata.ragresult`).
- `local_ai_content` → `local_ai_manager` (embedding, vecstores, hooks, ITT), declared in `version.php`
  (`local_ai_manager` ≥ 2026120100, Moodle `requires` 2026100502 = 5.3.2: routing/REST API and React/ESM frontend; the
  router rejects cookie-authenticated writes without session key since 5.3.2, MDL-90728, which the REST API relies on as
  CSRF protection).
- Moodle versions: only `local_ai_content` requires Moodle 5.3.2. `local_ai_manager` requires Moodle 5.0.1 (`requires`
  2025041401, because the address pinning of the Postgres vecstore relies on `curl_security_helper::$allowedips`,
  MDL-83762), `block_ai_chat` Moodle 5.0 (`requires` 2025041400); both support 5.0–5.3. Their RAG parts only use APIs
  available in 5.0(.1), block_ai_chat only enables the source selection if `local_ai_content` is present (`ragAvailable`).
- `local_ai_manager` does not know `local_ai_content`.