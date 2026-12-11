# Setup and usage

## 1. Administrators / tenant managers (local_ai_manager)
1. Enable tool `openaiembedding`, create a tool instance with an embedding model (e.g. `text-embedding-3-small`)
   and assign it to purpose `embedding`. **Currently all users must use the same embedding model**: the purpose
   configuration rejects different models for the basic and extended role, and all tenants sharing sources (e.g. course
   participants from other schools) have to configure the same model. Sources are only searchable with the embedding
   model they were indexed with (see [concept-multi-model-index.md](concept-multi-model-index.md)); several models
   become possible once several models per purpose can be configured.
2. Enable a vecstore subplugin (`qdrant` or `postgres`).
3. Tenant configuration → vector databases: create an instance (endpoint/API key, or for Postgres endpoint
   `postgresql://host:5432/db[?sslmode=...][&schema=...]`, user name and password, collection prefix).
   Encrypted connections are required unless `local_ai_manager/allowinsecurevecstore` is set.
   One collection per embedding model is created automatically, its dimensions are taken from the first vectors.
   Global instances require `local/ai_manager:manageglobalvecstores`.
4. "Test" checks the connection; "Set as primary" defines the vecstore for new indexing runs.
5. Deleting an instance shows its usage (sources) and offers to delete the vectors as well.
6. Optional, recommended: assign a (cheap) text generation tool to the internal purpose `searchquery` (section "Internal
   purposes" of the purpose configuration). It rewrites the chat message, the conversation and the system instructions
   (system prompt, persona) into a self-contained search query, so the sources are searched for the actual topic and for
   the materials the instructions require (e.g. persona "Answer based on the curriculum" + message about linear functions
   → search for the curriculum part about linear functions). Without a tool (or if the user reached its limit) the search
   uses the last two user messages instead, which works less well for references to the AI answers ("the second point")
   and ignores the system instructions. The purpose has no request limit by default; a limit is not recommended, see the
   warning in the quota configuration.

## 2. Users managing sources (local_ai_content)
1. Course navigation → Manage AI sources (`/local/ai_content/manage_sources.php?courseid=…`).
2. Activities: the switch "Available to AI" creates the source and, if indexing is available for you (primary vecstore and
   purpose `embedding`), queues the indexing right away (adhoc task, cron required); otherwise the source is only shared
   and can be indexed later with "Make searchable". Status is polled. Bulk actions: "Make searchable or update".
   Indexing uses your embedding model and quota. The status shows each embedding model the source is indexed with; if
   the source is not indexed with your model yet, "Make searchable for me as well" adds an index for it; if indexing
   with your model failed, "Try again" restarts it.
   If the content of an indexed activity changes (e.g. settings form, book chapters, lesson pages, folder files; checked
   by cron), the status shows "Content changed, needs to be made searchable again"; the old content stays searchable
   until you re-index it with "Update".
3. Documents: create, edit, delete documents in the course or globally (only with `managesources` in the system context).
   A document contains either entered text or an uploaded file ("Upload file", size limited by the admin setting
   `documentmaxbytes` and the site/course limits); the text of a file is extracted when the document is made searchable
   and can then be previewed but not edited. Everyone who may use the document can download its file.
   Changed text or a replaced file of an indexed document is re-indexed automatically with your embedding model; indexes
   of other models are deleted.
4. Backup/restore: course documents, activity sources and source selections are part of course and activity backups
   (restore setting "Include AI sources"); restored sources have to be made searchable again.

## 3. Users (block_ai_chat)
1. Select sources via the sources button in the chat header (shared sources; sources from other courses can be added).
   Per source choose "Look up" (the passages matching the question are searched, only for sources made searchable) or
   "Read fully" (the complete content is added to every request; the selection warns about long contents).
   The selection currently applies to the whole context, not per user.
   Selected sources not indexed with the user's embedding model are skipped; the answer lists them after the sources.
   The same applies to all sources selected for "Look up" if the purpose `embedding` is not available for the user
   (e.g. request limit reached); sources selected for "Read fully" are still used.
   Sources whose content changed since indexing are marked "Outdated" in the selection; if at least one selected source
   is outdated, a small warning triangle is shown at the sources button (answers may be based on the old content).
2. Every chat request uses the selected sources; the source list with links is shown below the answer. Messages are
   searched together with the conversation and the persona (see 1.6), so follow-up messages find the sources of the topic
   they refer to and a persona like "Answer based on the curriculum" finds the matching part of the curriculum.

## 4. Developer notes
PHPUnit integration tests of the vecstores only run with a reachable database: `QDRANT_TEST_ENDPOINT` (default `http://qdrant:6333`),
`PGVECTOR_TEST_DSN` (default `postgresql://vectors:vectors@pgvector:5432/vectors`); otherwise they are skipped.
