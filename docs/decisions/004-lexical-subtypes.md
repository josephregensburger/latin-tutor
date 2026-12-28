# 004 · Latin lexical subtypes

Accepted for M1.3. Schema implementation is pending.

Keep shared identity, language, lemma and part of speech on `Lexeme`. Store established Latin grammatical properties in one-to-one subtype tables. Each subtype uses `lexeme_id` as its primary key and foreign key. Enforce matching language and part of speech in PostgreSQL. A Latin noun cannot also have a Latin verb row.

| Subtype | Relational properties |
| --- | --- |
| `LatinNoun` | gender, optional declension, declension subtype, paradigm key, number restriction, indeclinability, `irregular` |
| `LatinVerb` | optional conjugation, conjugation subtype, paradigm key, voice behavior, person behavior, defectiveness, `irregular` |
| `LatinAdjective` | declension pattern, termination count, paradigm key, comparison availability, comparison irregularity, indeclinability, `irregular` |
| `LatinPronoun` | pronoun type, optional person, paradigm key, reflexive behavior, usage, defectiveness, indeclinability, `irregular` |
| `LatinAdverb` | optional paradigm key, comparison availability, `irregular` |
| `LatinPreposition` | placement |

Use a Boolean `irregular` on each applicable subtype. True means the lexeme has a verified exception to its expected inflection pattern. False means regular. Keep unknown classifications unresolved during import. Never infer irregularity from indeclinability, deponency or defectiveness alone. A flag cannot identify the affected forms. Require reviewed forms or supported rules before generating or grading exceptions.

The subtype owns this flag exclusively. Keep it off `Lexeme`, `WordForm` and both JSONB bundles. This keeps language-specific constraints local and gives reports a typed field.

Use a versioned `pg_jsonschema` check for `lexeme.inherent_features` that accepts an object (default `{}`) with unforeseen linguistic properties and excludes keys already represented relationally. Reserve canonical keys and reject aliases during import. The draft's closed Gender/Number list is superseded. Unreviewed properties cannot drive grading or generation. Promote established properties through a validated migration that removes the old JSON key. Retain strict versioned validation for `word_form.features`.

Storing all features in JSON would weaken subtype constraints. Requiring a new column for every experimental property would force premature schema changes. This split supports both validation and later linguistic review.

## LatinNoun

- Allow `declension` to be null even for regular declinable nouns. Limit known values to 1–5. An indeclinable noun must have a null declension. A missing declension alone gives no evidence of indeclinability.
- Use `declension_subtype` for the linguistic classification and `paradigm_key` for the specific inflection rules. Keep both on LatinNoun. Proposed storage allows either to be unknown. Validate known combinations against reviewed definitions before generation.
- Store exactly one `number_restriction` per classified noun using a single enum with `BOTH`, `SINGULAR_ONLY` and `PLURAL_ONLY`. Require an explicit value without a default. Hold unclassified imports for review instead of assuming both numbers.

## Shared lexical structures

Keep `Lexeme`, `WordForm`, `PrincipalPart`, `LexicalSense`, semantic classes and verb frames shared across languages. Language-specific role and paradigm records let us validate the same relationships without duplicating tables for each language.

- Scope `PrincipalPartRole` and `Paradigm` definitions by language and part of speech. Enforce unique codes within each scope and reject cross-language or wrong-part-of-speech references in PostgreSQL.
- Link each subtype's optional `paradigm_key` to the matching `Paradigm` definition. Keep inflection rules language-specific.
- Reference `PrincipalPartRole` through `PrincipalPart.role_id`. Require unique roles and unique positive ordinals per lexeme. Preserve citation text and constrain any optional word-form reference to the same lexeme. Use ordinal for the current school's presentation order. Defer a separate convention table until multiple conventions are needed.

## LatinVerb

- Share `lexeme_id` with a Latin verb lexeme. Allow null `conjugation` or values 1–4. An optional `conjugation_subtype` of `THIRD_IO` requires conjugation 3. Keep the subtype distinct from the optional paradigm key.
- Require one `voice_behavior` from `STANDARD`, `DEPONENT` and `SEMI_DEPONENT`. Use `person_behavior` with `PERSONAL`, `IMPERSONAL` or `BOTH` to distinguish verbs that permit both uses. Constrain individual constructions through sense-specific frames.
- Keep `defective` and `irregular` as independent Booleans. Use reviewed rules or forms to establish which forms exist. Missing source data alone cannot establish defectiveness.
- Store transitivity, governed cases and semantic restrictions through `LexicalSense`, `VerbFrame` and its roles. Store ordered citation forms through `PrincipalPart`.

## LatinAdjective

- Share `lexeme_id` with a Latin adjective lexeme. Allow an optional `declension_pattern` of `FIRST_SECOND` or `THIRD`. Require a null pattern when `indeclinable` is true.
- Allow an optional `termination_count` from 1 to 3 for distinct positive nominative singular forms across genders. Validate the optional `paradigm_key` against the shared Latin adjective paradigms.
- Require `comparison_availability` to be `FULL`, `PARTIAL` or `NONE`. Reviewed forms or rules identify the supported degrees. Keep `comparison_irregular` separate from declensional `irregular` because an adjective can decline regularly yet form its comparative or superlative irregularly.
- Use required Booleans for `indeclinable`, `irregular` and `comparison_irregular`, defaulting to false. Resolve unknown classifications during review before relying on defaults.
- Store gender, number, case and degree in `WordForm.features`. Use shared principal parts and roles for citation forms. [Enclitic coordination](../design/latin-conjunction.md) remains a separate design discussion.

## LatinPronoun

- Share `lexeme_id` with a Latin pronoun lexeme. Require one primary `pronoun_type` from `PERSONAL`, `REFLEXIVE`, `DEMONSTRATIVE`, `RELATIVE`, `INTERROGATIVE`, `INDEFINITE`, `INTENSIVE`, `IDENTITY` or `NEGATIVE`. Allow null `grammatical_person` or values 1–3.
- Require `reflexive_behavior` to be `REFLEXIVE`, `NON_REFLEXIVE` or `BOTH`. The reflexive pronoun type requires reflexive behavior. Require `usage` to be `SUBSTANTIVAL`, `ADJECTIVAL` or `BOTH`.
- Keep `defective`, `indeclinable` and `irregular` as independent required Booleans defaulting to false. An indeclinable pronoun must have a null `paradigm_key`. Otherwise the optional key references a Latin pronoun paradigm. Use reviewed rules to determine available forms.
- Preserve contextual function and intended referent in the exercise. For example, classify *is, ea, id* as demonstrative while allowing third-person personal use in context.

## LatinPossessive · Option B

A `LatinAdjective` can have one optional `LatinPossessive` row. Its `lexeme_id` is both the primary key and a foreign key to `LatinAdjective.lexeme_id` with cascading deletion. This reuses adjective inflection and avoids a second pronoun record for the same lexeme.

Require `possessor_person` (1–3), `possessor_number` (`SINGULAR`, `PLURAL` or `BOTH`) and a Boolean `reflexive` marking a dedicated reflexive possessive. Record *suus* as third person, `BOTH`, reflexive. The adjective form agrees with the possessed noun in gender, number and case. Resolve the actual possessor in context. Keep genitive *eius* with its pronoun lexeme even when it expresses possession.

## LatinAdverb

- Share `lexeme_id` with a Latin adverb lexeme. The optional `paradigm_key` references a Latin adverb paradigm.
- Require `comparison_availability` using the same `LatinComparisonAvailability` enum as adjectives (`FULL`, `PARTIAL`, `NONE`). The required Boolean `irregular` defaults to false and flags irregular comparison. Review unknown classifications before import.
- Store each form's degree in `WordForm.features`. Adverbs need no `indeclinable` flag. Classify meanings through `LexicalSense` and `SemanticClass`. A shared `LexemeRelation` for derivation remains an open proposal.

## LatinPreposition and LatinPrepositionGovernment

For the MVP, keep case requirements specific to each prepositional sense. For example, selecting the location sense of *in* requires an ablative complement, while selecting the destination sense requires an accusative complement. A single “both” value would lose that distinction.

- `LatinPreposition` shares `lexeme_id` with a Latin preposition lexeme. Its only additional column is required `placement` (`PREPOSITIVE`, `POSTPOSITIVE` or `BOTH`). Omit irregularity, indeclinability and paradigm fields.
- `LatinPrepositionGovernment` uses the composite primary key `(lexeme_id, sense_id, governed_case)`. Reference the preposition by `lexeme_id` and the matching `LexicalSense` by `(lexeme_id, sense_id)` to prevent cross-lexeme assignments.
- Use shared `LatinCase` values for governed cases. Map them explicitly to the corresponding `WordForm.features` case codes. Only reviewed sense and case combinations may drive generation.
- Keep variants in `WordForm`, semantic classifications on senses and context-dependent attachment in the Latin realization rules.

Defer a generalized `LatinCaseGovernment` table across parts of speech. Revisit after reviewing `VerbFrame` if concrete requirements justify sharing that structure.

## Dec 27 clarification · scalar inherent features

Use an object with lower camelCase keys and boolean, number or string values. The empty object means no additional properties supplied. Omission is distinct from false and zero. Reject null, nested structures, arrays and reserved names at ingestion and in PostgreSQL. Open keys still require linguistic review. The reserved list cannot identify every possible alias or source-specific term.

Parent approved one explicit exception for the original Latin WordNet morphology tag. Preserve `lwnMorphology` as an optional nonblank string even where it duplicates structured information. Keep the exact spelling. Structured classifications and reviewed form features remain authoritative. Do not use the tag directly for grading, generation or unique identity. Defer decoding and conflict resolution to M2.1.3. Keep URIs and provenance outside this object.
