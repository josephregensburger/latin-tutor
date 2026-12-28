# Word-form retrieval · M2.1.4.4

[WordFormReader](../../lib/contracts/lexical/word-form-reader.ts) reads stored analyses attached to Latin lexemes. [createWordFormReader](../../apps/api/database/word-form-reader.ts) accepts a caller-owned PostgreSQL client, transaction client or pool.

- `findFormById` returns a single analysis or null.
- `findFormsByLexeme` returns all matching analyses for a lexeme, including those with stale search keys.
- `search` returns one page of spelling matches ordered by numeric lexeme ID and form ID. The default page starts at offset zero with 50 results. The maximum page size is 200.

Both list methods accept optional review status and grammatical features. A row must contain every requested feature and may contain additional ones. For example, a filter of `{ Case: "Acc" }` includes singular and plural accusatives. With no filters, all review states and analyses are visible.

Exact search compares the supplied spelling with the stored surface form. NORMALIZED compares the existing search key with the input after case, whitespace and macron normalization. A stale key can cause missed or unexpected matches. The lemma-only i/j and u/v substitutions do not apply here. Each result retains its original spelling, features, origin and source reference.

A match alone establishes neither answer validity nor exercise eligibility. The reader never ranks alternatives or generates missing forms.
