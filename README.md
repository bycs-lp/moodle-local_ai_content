# moodle-local_ai_content

Utility and service plugin for AI-related content handling in Moodle.

`local_ai_content` is designed as a reusable foundation for other plugins that
need to process content for AI workflows. It provides shared services,
centralized processing logic and common operational features (cache, logging,
privacy handling), so consuming plugins do not need to reimplement the same
infrastructure.

The plugin currently provides:

- **Text extraction from Moodle files**.
- **AI sources (RAG, retrieval augmented generation)**: course activities and
  documents (entered text or uploaded files) are shared with AI, indexed in a
  vector database of `local_ai_manager` and added to AI requests (e.g. in
  `block_ai_chat`), either as relevant excerpts or with their complete content.

Detailed project documentation of the RAG feature: [docs/README.md](docs/README.md).

## Requirements

- Moodle 5.3.2 or later (REST API via the routing subsystem with the session key check of
  cookie-authenticated writes, React/ESM frontend).
- `local_ai_manager` (embedding, vector stores, hooks). `local_ai_manager` and
  `block_ai_chat` themselves still run on Moodle 5.0.1+/5.0+; the AI sources are only
  available where this plugin is installed.

## Positioning

- **Service plugin for other plugins** - not a standalone end-user feature plugin
  (except the source management page for teachers).
- **AI content utility layer** - central place for content preprocessing
  capabilities used by AI-enabled Moodle plugins.

## Text extraction service

The text extraction service reads textual content from different file types
(plain text, images, PDFs, office documents) using a configurable AI backend
and Moodle document conversion capabilities where required.

Key behavior:

- **Unified extraction API** via `\local_ai_content\document_extractor`.
- **Pluggable backend selection** (`local_ai_manager` ITT purpose or Moodle core
  AI subsystem, based on plugin settings).
- **Content-hash caching** to avoid repeated expensive extraction runs.
- **Admin test page** to validate extraction behavior for current site config.

## Typical integration

Consumer plugins resolve the service via DI and call the extractor:

```php
$extractor = \core\di::get(\local_ai_content\document_extractor::class);
$text = $extractor->extract_text_from_file($file, $contextid, $userid, 'your_component');
```

The `your_component` value should identify the caller component for traceability
in logging/auditing.

## Supported file types (text extraction)

- **Plain text** (TXT, CSV) - direct read, no AI required.
- **Images** (PNG, JPEG, WebP, GIF) - via AI image-to-text when supported by
  the configured backend.
- **PDF** - via backend-native handling or PDF page rendering (`pdftoppm`) plus
  image-to-text; converter fallback if available.
- **Office and markup documents** - via enabled `core_files` converters
  (conversion to text). Candidate extensions: DOC, DOCX, RTF, ODT, XLS,
  XLSX, ODS, PPT, PPTX, ODP, HTML, HTM. HTML, XML and RTF are deliberately not
  read directly.
- **Connector-native types** - additional MIME types declared by the configured
  backend.

Availability depends on backend capabilities and server converter setup. Use the
admin test page, `document_extractor::get_supported_types()` (e.g. `['.pdf', ...]`),
`get_supported_extensions()` (display string) or `is_file_supported()` to inspect
the current effective support.

## AI sources (RAG)

- **Source management** (course navigation -> *Manage AI sources*, capability
  `local/ai_content:managesources`): share activities and course or global
  documents (entered text or an uploaded file) with AI and index ("make
  searchable") them with the embedding model of the current user.
- **Source selection** (e.g. via the sources button of `block_ai_chat`, capability
  `local/ai_content:selectsources`): select the sources used in a context, each
  either "Look up" (searched via RAG, requires an index) or "Read fully"
  (complete content added to every request).
- **Retrieval**: the selected sources are added to AI requests of all purposes via
  the hook `\local_ai_manager\hook\additional_prompt_context`; the sources used are
  returned in the result data (`contextdata.ragresult`). The request options
  `sourceids` (selected sources) and `maxretrievedchars` (maximum length of the
  retrieved excerpts, overrides the admin setting) are registered via the hook
  `\local_ai_manager\hook\additional_request_options`.
- **Public API** for other plugins: `\local_ai_content\content_sharing`
  (`is_module_shared()`, `get_module_content()`) and
  `\local_ai_content\context_sources` (read and save the source selection of a
  context).
- **Embedding the source selector** in other plugins: as modal (renderer method
  `source_selector_launcher()`, JS `openSourceSelectorModal()`), embedded into a
  page (`source_selector_page()`) or as form element
  (`\local_ai_content\form\source_selector_element`, saved when the form is
  processed), see [docs/usage.md](docs/usage.md), section 4.1.
- **Backup/restore**: course documents (with files), module sources and source
  selections are backed up; restored sources are copies without index.

Requires `local_ai_manager` with an embedding tool and a vector database
configured (see [docs/usage.md](docs/usage.md)).

## Error contract (text extraction)

`extract_text_from_file()` returns an empty string **only** when content is
truly empty/unextractable as text, and throws `moodle_exception` for actual
processing failures.

Callers should therefore:

- handle empty string as "no text content" (not an error), and
- use `try/catch` for operational failures.

Representative error strings include:

- `error_unsupportedfiletype`
- `error_filenotreadable`
- `error_ainotavailable`
- `error_airequestfailed`
- `error_ittnotsupported`
- `error_conversionfailed`
- `error_pdfrenderingunavailable`

## Configuration

Site administration -> Plugins -> Local plugins -> **AI Content Manager**:

- **AI backend** - backend used by extraction paths that require AI.
- **Cache lifetime (days)** - retention for extracted text cache entries.
- **Extraction prompt** - prompt for AI image-to-text requests.
- **Maximum length of retrieved content** (`ragmaxretrievedchars`) - default for
  the RAG retrieval (the minimum similarity is a property of the embedding
  model in `local_ai_manager`).
- **Warning lengths of complete contents** - when the source selection warns
  about adding complete sources to AI requests.
- **Chunks per embedding request** - batch size when indexing a source.
- **Maximum size of document files** - upload limit for files of documents
  (site and course limits apply in addition).
- **Test text extraction** - upload and inspect extraction behavior.

Capabilities:

- `local/ai_content:testextraction` - test page access.
- `local/ai_content:managesources` - manage sources.
- `local/ai_content:selectsources` - select the sources of a context.
- `local/ai_content:usesource` - use sources of a course.
- `local/ai_content:useglobalsources` - use global sources.

## PDF rendering recommendation

For reliable PDF extraction quality, install Poppler `pdftoppm`.

Debian/Ubuntu:

```bash
sudo apt-get install poppler-utils
```

RHEL/CentOS/Fedora:

```bash
sudo dnf install poppler-utils
```

Configure in:

Site administration -> Server -> System paths -> **Path to pdftoppm**

This maps to `$CFG->pathtopdftoppm`. If not configured, `pdftoppm` is expected
in system `PATH`.

## Roadmap direction

`local_ai_content` is intended to host additional reusable AI content services
in the future (for example, normalization or metadata enrichment), while keeping
a stable service-plugin contract for consuming plugins.

## Credits ##

Many thanks to the following people, who contributed to the AI sources (RAG) in different roles at MoodleMoot DACH
2026 and partly already before:

- Anja Astafiev
- Michael Hughes
- Julia Lee
- Paola Maneggia
- David Pesce

Special thanks to Michael Hughes, who already provided an architecture proposal and a proof-of-concept pull request
beforehand.

## License ##

2026, ISB Bayern

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.
