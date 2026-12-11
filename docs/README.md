# RAG project (MBS-10900) – documentation

Living project documentation for RAG (retrieval augmented generation) across the plugins `local_ai_manager`,
`local_ai_content` and `block_ai_chat`. Update it with every major change.

| File | Content |
|---|---|
| [architecture.md](architecture.md) | Components, data model, flows, endpoints, dependencies |
| [usage.md](usage.md) | Setup and usage per role, developer notes |
| [concept-multi-model-index.md](concept-multi-model-index.md) | Concept: parallel indexes per embedding model (implemented) |

## Status
- Branch `MBS-10900-Implement_RAG` in all three plugins, documentation checked against the code on 2026-12-08.
- Working mode: draft (final upgrade steps and version bumps, performance review still open).
- The branch also contains commits with other prefixes: `MBS-10716` (ai_content, source management page),
  `MBS-11019` (ai_manager, version.php/test fix).

## Scope of changes (since branch start, as of 2026-12-08)
| Plugin | Base commit | Scope |
|---|---|---|
| `local_ai_manager` | `7eb3318` | 182 files, approx. +12400 lines (vecstore subplugins, embedding purpose/tool, internal purposes incl. searchquery, request option/context hooks) |
| `local_ai_content` | `b198cf7` | 295 files (incl. JS build files), approx. +29600 lines (sources, documents with files, indexing, retrieval, selection modes, backup/restore, REST, React UI) |
| `block_ai_chat` | `c3bc465` | 29 files, approx. +500 lines (source selection in the chat, source list in answers) |
