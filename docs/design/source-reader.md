# Source identity and provenance retrieval · M2.1.4.7

[SourceReader](../../lib/contracts/vocabulary/source-reader.ts) exposes stored document metadata and reviewed Latin identity links. The [PostgreSQL implementation](../../apps/api/database/source-reader.ts) accepts a caller-owned client, transaction client or pool. Each lookup takes at most one read. Use a caller-owned repeatable-read transaction for a consistent snapshot across several readers.

| Lookup | Result |
| --- | --- |
| `findDocumentByKey(sourceKey)` or `findDocumentById(id)` | One source document or null. Unknown reference and revision remain null. |
| `findDocumentsByIds(ids)` | Each existing requested document once, in numeric ID order. Match results by ID. Missing IDs have no row. |
| `findEntry({ sourceKey, lexemeKey })` | A stored Latin lexeme mapping and its local sense mappings, or null. An empty senses array means no verified sense links. |
| `findEntriesByLexeme(lexemeId)` | All Latin links ordered by document ID and exact source entry key. Sense links are ordered by their local keys. |

Source keys identify revisions. A sense key belongs to one entry in one revision. Read the recorded source and reviewed spellings even if the current lemma has changed. The stored review fingerprint represents the evidence at verification. Use [identity resolution](lexical-identity.md) to compare an incoming record before reuse. Retrieval does not revalidate the original decision or rank sources.

For provenance, collect the non-null document IDs from [lexical entry](lexical-entry-reader.md) citations and [curriculum list](curriculum-reader.md) metadata. Resolve those IDs in one batch and keep each original citation or locator attached to its owner. A citation can refer to a document without an identity mapping. Leave unlinked references, including word-form reference text, as supplied. Never infer a document from matching text or treat a verified mapping as approval for practice.
