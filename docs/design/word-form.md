# WordForm review · M1.3

## Existing storage

One row represents one analysis of a spelling for one lexeme. The active lexical_core migration matches the handoff's native uniqueness rule on (lexeme_id, surface_form, features). Different cases may share a spelling, different lexemes may share a spelling and analysis, and distinct spelling variants may share features. JSONB key order does not distinguish analyses. Changing origin or review status cannot create another copy. PrincipalPart uses the same-lexeme composite foreign key.

The search_form index supports candidate lookup. The GIN index supports feature containment. Neither establishes a single correct answer. The v1 JSON Schema checks keys and values but permits an empty object and linguistically incomplete combinations.

## Latin spelling

Use latinWordFormSpelling at import and normalizeLatinSpelling for queries. Retain the exact surface for display. For search, decompose Unicode, remove combining macrons, recompose, trim, lowercase and collapse whitespace. Preserve punctuation, other accents, i/j and u/v distinctions. Reject empty keys at import and report the source row. No importer is wired yet.

For example, synthetic FĪX and FIX both match fix. Return all candidate analyses with their original spellings. Never use the key alone for deduplication or grading. PostgreSQL's current raw tuple can distinguish composed and decomposed macrons. Flag NFC-equivalent duplicates with the same lexeme and features during import for source reconciliation.

## Approved review states

WordFormReviewStatus restricts each analysis to PENDING (default), APPROVED or REJECTED. Only APPROVED analyses may feed student generation, subject to linguistic validation. The enum prevents typos. Selection still needs to enforce eligibility.

The word_form_review migration uppercases legacy values before casting. Inventory distinct statuses before rollout. Unknown values block migration and require explicit reconciliation.

## Approved provenance

WordFormOrigin requires IMPORTED, GENERATED or MANUAL. The required, nonblank sourceReference identifies a dataset entry, versioned rule or authored record respectively. Approval leaves origin intact. Exclude synthetic fixtures from production imports. Route conflicting provenance to review.

For upgrades, inspect legacy origin text before rollout. The migration accepts only KIND:reference with a known case-insensitive kind and nonblank reference. It splits at the first colon. A bare kind or an unresolved source blocks migration until independently reconciled. New writes supply separate fields. Source authenticity still requires import validation.

## Proposed application behavior

Reopen review when spelling, lexeme, features or provenance changes. Preserve alternative approved analyses and defer answer acceptance to the exercise policy. Return unsupported when no eligible form exists.

## M2.1.2 domain contract

Both import versions reuse wordFormEvidenceV1 for spelling, features, origin and citation. wordFormV1 adds persisted bigint identifiers and review status. The repository must omit searchForm when mapping rows. approvedWordFormCandidates filters by lexeme and approval while retaining all matching analyses. An empty result gives no supported candidate. Task-specific completeness, realization and answer acceptance remain separate decisions for M2.3 and M2.5.
