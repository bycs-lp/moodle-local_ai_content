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
### 4.1 Embedding the source selector
Other plugins embed the source selector of a context in one of three variants (architecture: [architecture.md](architecture.md),
section 3.7). The selection always belongs to the context and applies to all its users. `defaultmode` decides how newly
selected sources are used (`selection_mode::SEARCH` by default; e.g. `FULL` for question generation).

**Modal** (button opening the selector, which saves the selection itself):
```php
echo $PAGE->get_renderer('local_ai_content')->source_selector_launcher($context, \local_ai_content\selection_mode::SEARCH);
```
From JavaScript: render the template `local_ai_content/source_selector` (`{contextid, defaultmode}`), or open the modal
without button:
```js
import {openSourceSelectorModal} from 'local_ai_content/source_selector'; // AMD
await openSourceSelectorModal(contextid, {defaultMode: 'full'}); // Resolves when the modal is closed.
```
ES modules import `openSourceSelectorModal` from `@moodle/lms/local_ai_content/SourceSelectorModal`.

**Page** (embedded with own save and discard buttons, saves the selection itself; not inside a form):
```php
echo $PAGE->get_renderer('local_ai_content')->source_selector_page($context, \local_ai_content\selection_mode::FULL);
```

**Form** (the selection is a form value; nothing is saved until the form is processed):
```php
use local_ai_content\form\source_selector_element;

// In definition().
source_selector_element::register();
$mform->addElement(source_selector_element::TYPE, 'sources', get_string('sources', 'mod_myplugin'), [
    'context' => $context,
    'defaultmode' => \local_ai_content\selection_mode::FULL, // Optional.
]);
$mform->hideIf('sources', 'mode', 'neq', 1); // Works like for other elements.

// In validation(): $data['sources'] is a \local_ai_content\selected_sources, malformed values are rejected by the element.
if ($data['sources']->is_empty()) {
    $errors['sources'] = get_string('nosources', 'mod_myplugin');
}

// When processing the form: save the selection (requires local/ai_content:selectsources in the context); returns the
// selection as stored, without the sources the user may not use.
$stored = \core\di::get(\local_ai_content\context_sources::class)->save_selection($context, $data->sources);
$sourceids = implode(',', $stored->get_sourceids()); // E.g. as request option "sourceids" for local_ai_manager.
```
The element shows the stored selection by default; `set_data(['sources' => $selectedsources])` sets another one. It
cannot be part of a group. Example: `qbank_questiongen` (`classes/form/story_form.php`, `story.php`).

**Reading the selection** without UI: `\core\di::get(\local_ai_content\context_sources::class)->get_selection($context)`.

The embedded variants have a fixed height; change it with the CSS custom property
`--local_ai_content-source-selector-height` on a surrounding element.

### 4.2 Tests
PHPUnit integration tests of the vecstores only run with a reachable database: `QDRANT_TEST_ENDPOINT` (default `http://qdrant:6333`),
`PGVECTOR_TEST_DSN` (default `postgresql://vectors:vectors@pgvector:5432/vectors`); otherwise they are skipped.
