# M2.1.3 · Lexical identity resolution

## Implemented decision rules

Use a validated source document key and its stable local lexeme key. Ignore list position and page as identity. A revision reusing both keys should resolve to the same record unless evidence conflicts. The repository must supply all matching mappings, mapped targets and search results for the Latin headword. Include rows without a completed classification. A failed lookup must propagate as an error.

| Outcome | Meaning |
| --- | --- |
| MATCHED | A verified association still agrees with the reviewed spellings, normalized lookup, part of speech and available tag evidence. |
| REVIEW | One plausible candidate needs confirmation. |
| AMBIGUOUS | Multiple candidates remain, returned in ID order. |
| NEW | No mapping or candidate. Propose creation during import review. |
| CONFLICT | Stop on multiple mappings, a missing target, a changed spelling, a part-of-speech conflict or contradictory WordNet tags. |

The resolver never writes, merges, assigns approval, or decides whether to update an existing record. The LWN tag is compared verbatim when both sides supply it. Equal tags or a shared translation cannot establish identity. A missing URI requires a stable curated source key. Keep synthetic batches isolated from the production lookup and write path.

## Approved storage · LexemeSourceIdentity

The database stores verified links in LexemeSourceIdentity. The primary key combines sourceDocumentId and sourceLexemeKey. Reference SourceDocument and Lexeme with restrictive foreign keys. Retain sourceLemma and reviewedLemma as the exact spellings at verification. Index lexemeId without uniqueness. A packet entry and a dictionary entry may refer to one lexeme. Homographs can have independent associations. Keep source revision and title on SourceDocument. A source adapter may use a verified external identifier as the local key. Never manufacture keys from row order.

Write only verified links. A changed target requires explicit review. On concurrent creation, verify an existing association or roll back the entire transaction, including any proposed lexeme. Never silently replace an association. Keep curriculum authority, source priority and review of educational content separate.

## Repository

Use resolveStoredLexeme for a validated incoming entry. Look up the mapped target even when it has moved outside the search results. A changed source or reviewed spelling needs reconciliation, including spelling changes that leave the search key unchanged.

Call saveVerifiedLexemeMapping only after a trusted review and pass the target ID and spelling seen during review. A source file cannot submit this decision. A new association returns CREATED. An identical retry returns UNCHANGED. A conflicting choice raises LexemeMappingConflict. Use a shared transaction client when creating any related records and propagate conflicts to roll back the transaction. The repository never updates an existing link.

## Follow-up

Design mappings for source-local gloss and form keys in their parent scope. Compare structured classification and principal-part evidence before merging content. Verify populated re-imports, conflicting retries and concurrent writes in M2.2. A repeated resolver result alone does not prove idempotent persistence.

## Sense resolution · M2.1.3

Resolve the source lexeme first. A source sense key is meaningful only inside that source and entry. A sense attestation records where evidence was found. A verified mapping records which meaning the reviewer selected. Neither action approves an exercise.

The read-only resolver takes an already matched lexeme, trusted links and a complete set of its stored senses. Keep pending and rejected records visible to reviewers. With no reviewed link, return every sense of the lexeme in stable ID order. Exact label, definition and same-language NFC gloss overlaps help explain candidates. Legacy glosses without a language and undetermined-language translations yield no overlap. A lone candidate still requires review. With no candidates, propose a new sense. A reviewer may also choose a new sense when existing meanings are unsuitable. Never merge on wording or curriculum priority.

For a verified link, require the same lexeme and an existing target. A versioned SHA-256 fingerprint checks the incoming label, definition and ordered-by-key translations plus the reviewed target label and definition. This detects changes to reviewed wording without storing another JSON document. It excludes citation locations, review states and the target's evolving gloss collection. It cannot detect semantic changes outside those fields. Keep the original evidence available for human review. A conflict holds the link for reconciliation.

### Approved persistence · LexicalSenseSourceIdentity

LexicalSenseSourceIdentity uses the primary key (sourceDocumentId, sourceLexemeKey, sourceSenseKey), lexemeId, senseId and reviewedEvidence. Use a composite foreign key to LexemeSourceIdentity (sourceDocumentId, sourceLexemeKey, lexemeId) backed by a matching unique constraint. Reference LexicalSense (lexemeId, id) through (lexemeId, senseId). These constraints keep the parent mappings consistent. Allow multiple source keys to point to one canonical sense. Preserve LexicalSenseSource for independent citations. No automatic backfill from glosses.

Use resolveStoredSense with a validated source entry and its sense. The repository resolves the parent first and returns BLOCKED if it cannot be verified. All candidate sense IDs and matching gloss IDs remain bigint values, including IDs above the JavaScript safe integer limit.

After explicit review, pass the selected sense ID and the fingerprint computed from the evidence shown at review time to saveVerifiedSenseMapping. The server rechecks the evidence. An identical retry returns UNCHANGED. A new link returns CREATED. Competing targets and stale evidence raise SenseMappingConflict. Supply the transaction client when importing related rows and roll back on conflict. The fingerprint detects edits but grants no authority. Never accept a review decision from a vocabulary document.

The migration starts with an empty mapping table. Existing citations and approval states remain unchanged. A review interface and an explicit workflow for superseding a verified decision remain future work.

## Gloss resolution · M2.1.3

Use resolveStoredGlosses on a validated source entry and its complete sense. It checks the parent mapping and compares translations from the same database snapshot as the sense fingerprint. A changed fingerprint pauses resolution for review. V1 entries lack a gloss key and language. Establish both before resolving them. Keep undetermined languages blocked.

Within a verified sense and language, exact text identifies an existing gloss under the database unique constraint. Return its review status even when pending or rejected. The source-local glossKey identifies the decision within this document. If no exact text matches, Unicode NFC, lowercase and punctuation or whitespace folding can surface possible duplicates for human review. Preserve accents, words and original citations. Suggest NEW for other wording. Never split a supplied phrase or derive grading equivalence.

The resolver is read-only. It neither selects translations for a curriculum nor grants approval. No additional identity table is needed for exact lookup today. During M2.2, resolve source-local selections within the reviewed batch and retain independent attestations. Revisit durable gloss-key mappings if the application must track editorial changes to a particular translation independently of the parent sense. A changed canonical spelling alone cannot be tracked by the current sense fingerprint.

## Word-form resolution · M2.1.3

Use resolveStoredWordForms with the registered source key and a validated v1 or v2 entry. Resolve the parent lexeme first. A missing or disputed mapping blocks all forms. Read every analysis under the verified lexeme, including pending and rejected rows, so an outdated search key cannot hide an existing record.

Compare the complete feature bundle irrespective of JSON object key order. A different bundle can represent a separate analysis of the same spelling. A partial bundle does not establish equivalence. With the same features, an exact surface spelling and unchanged origin and citation return the stored ID and review state. Different provenance on an exact record requires reconciliation. NFC-equivalent spelling and broader normalized spelling collisions go to review in that order. Preserve the original spelling. Lemma-only u/v and i/j folding never applies here.

The result pairs decisions with the source-local formKey in input order. NEW proposes a separate record and confers no linguistic approval. The resolver neither modifies records nor grades responses. The database tuple supplies exact identity. There is no permanent mapping from formKey to a row across source revisions. M2.2 must handle conflicting evidence and linked citations in the same import transaction.
