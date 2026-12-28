# 012 · Principal-part citations and review

Parent confirmed the course order. Nouns use nominative singular then genitive singular. Verbs use first-person singular present active indicative, present active infinitive, first-person singular perfect active indicative and perfect passive participle. The migration registers these six role codes under Latin without changing existing definitions. The school order is in lib/latin/principal-part.ts. Other roles remain possible. Pronoun citations and exceptional conventions await course evidence.

Keep the citation as supplied, including abbreviations. A full form can be linked later within the same lexeme. Approval of a citation does not approve a linked word form, its analysis, or an answer key.

| Availability | Evidence |
| --- | --- |
| PRESENT | Nonblank citation, optional form link |
| UNKNOWN | Availability unresolved |
| UNAVAILABLE | Evidence that the form does not exist |
| NOT_APPLICABLE | The role does not apply |

Only PRESENT permits text or a form link. Missing rows assert nothing. Store multiple references in PrincipalPartSource. Legacy text remains PRESENT and starts PENDING, without invented sources. Blank legacy text blocks migration for review. Approval and availability are independent. The school citation filter requires PRESENT, APPROVED, an attestation and the correct role for the course position. Curriculum scope and instructor keys still apply separately.

Vocabulary import v1 is unchanged. Version 2 accepts citation-specific sourceReference and availability. Existing citations with text imply PRESENT when availability is omitted. When the citation reference is omitted the future importer should use the entry reference. Explicit missing states require a sourceReference and omit citationText and wordFormKey. Imports cannot supply review decisions.

## December 28 · Plural-only nouns

Parent approved nominative plural followed by genitive plural for PLURAL_ONLY nouns. BOTH and SINGULAR_ONLY use the original singular pair. Require explicit noun number restriction for school citation eligibility. Unknown classification withholds eligibility. Import validation rejects a known noun role at the wrong ordinal or number. The data migration registers NOMINATIVE_PLURAL and GENITIVE_PLURAL without replacing existing roles. The current application target requires all eight noun and verb roles.
