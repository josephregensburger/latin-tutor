# Curriculum vocabulary retrieval · M2.1.4.6

[CurriculumVocabularyReader](../../lib/contracts/vocabulary/curriculum-reader.ts) accepts the exact course and list keys used by vocabulary imports. The [PostgreSQL reader](../../apps/api/database/curriculum-reader.ts) uses a single parameterized SELECT on a caller-owned client, pool or transaction. All Latin list kinds are readable, including pronoun and verb lists.

`findByKey({ courseKey, listKey })` returns null for a missing Latin list. A stored list with no members returns its metadata and an empty array. Invalid keys and malformed rows raise validation errors. Nullable document IDs, locators, textbook pages and original member text remain as stored.

Members retain source ordinal order, gaps and repeated lexical identities. Reader v2 returns a nonempty lexemes array per member under [ADR 014](../decisions/014-curriculum-member-lexemes.md). Links are ordered by numeric lexeme ID. Each has its own selections ordered by sense ID, with gloss IDs ordered numerically. This order conveys no preference. An empty set of senses and a selected sense with no glosses remain distinct. Both supply no prescribed wording.

For each link use its lexeme ID for [entry retrieval](lexical-entry-reader.md) and pass only that link's selections to [eligibleRecallGlosses](../../lib/lexical/eligibility.ts) with the curriculum scope. The reader preserves pending selections. Approval, attestation and language checks remain with the [existing recall policy](../decisions/011-senses-and-glosses.md).
