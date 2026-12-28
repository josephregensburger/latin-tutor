# 010 · Latin headwords and indexed lookup

Use [Latin WordNet](https://latinwordnet.exeter.ac.uk/api) citation conventions. For a matched record use the returned lemma in NFC, preserving source spelling separately if transformed. The query string can differ from the returned headword. Keep principal parts, prosody, morphology, glosses and external identifiers separate. Never infer a source match from spelling alone.

## Citation conventions

- Nouns ordinarily use the nominative singular. Preserve attested exceptions such as plural-only nouns.
- Verbs ordinarily use the first-person singular present indicative active. Deponents use their corresponding passive-shaped citation. Keep the attested citation for impersonal and defective verbs.
- Adjectives ordinarily use the masculine nominative singular or the shared citation form for the appropriate terminations. Preserve the source morphology independently.
- Use the reviewed dictionary citation for other categories. The WordNet index documents n, v, a and r. Do not assume full coverage of our classifications.

These conventions guide source review. The Zod schema checks spelling structure. It cannot verify a grammatical citation or identify a WordNet record. Keep verified school spelling and macrons available for presentation and grading.

## Verified API examples

Checked 2026-12-27. [virtus](https://latinwordnet.exeter.ac.uk/api/lemmas/virtus/) returns uirtus. [jus](https://latinwordnet.exeter.ac.uk/api/lemmas/jus/) and [ius](https://latinwordnet.exeter.ac.uk/api/lemmas/ius/) return ius with URI i3100. [amo](https://latinwordnet.exeter.ac.uk/api/lemmas/amo/) is first conjugation. [dico](https://latinwordnet.exeter.ac.uk/api/lemmas/dico/) has two verb records. [furor](https://latinwordnet.exeter.ac.uk/api/lemmas/furor/) has a noun and a deponent verb. The latter returned an empty URI. Require review for unresolved identities. [antiquus](https://latinwordnet.exeter.ac.uk/api/lemmas/antiquus/) has a masculine tag and [omnis](https://latinwordnet.exeter.ac.uk/api/lemmas/omnis/) a common-gender tag.

## Search

Store searchLemma alongside lemma and retain the exact index. Index languageCode and searchLemma together without a uniqueness constraint. Latin searches use normalizeLatinSpelling followed by v → u and j → i. Keep these additional mappings local to lemma lookup. A search hit is a candidate and confers no grading equivalence or review status.

PostgreSQL backfills the column and maintains it on writes. Other languages retain their original headwords. Keep normalizeLatinLemma and lexeme_search_key_v1 in sync with database parity tests. A rule change needs a migration to recompute stored keys. Test unusual Unicode and locale behavior before deployment.
