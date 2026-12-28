# LexicalSense

[ADR 011](../decisions/011-senses-and-glosses.md) supersedes the M1.3 single-gloss storage design below. Current contracts support multiple glosses, independent review, source attestations and explicit curriculum selection.

## Historical M1.3 review

A sense represents one meaning of a lexeme. A gloss is a short translation used to present that meaning. Two senses can share a gloss and differ in their constructions. Conversely, two acceptable translations of one meaning need no extra sense. Preserve supplied wording and avoid splitting punctuation into an answer list.

## Storage before the review migration

The active schema and handoff share id, lexemeId, required gloss, optional definition and optional sourceReference. The active unique key (lexemeId, id) supports lookup by lexeme and ensures LatinPrepositionGovernment references a sense of the same preposition. Its primary key prevents a repeated case for that sense. The handoff also links semantic classes and verb frames to the sense. Both relationships await implementation.

## Approved storage · Dec 27

- Keep the existing keys. Reject blank glosses and keep definition optional. Match imports using stable source identifiers. Reconcile ambiguous matches manually and never merge senses solely by gloss.
- Require a nonblank sourceReference identifying the source entry and meaning. A single source entry can supply multiple meanings. Reconcile missing references before migration.
- Use a separate LexicalSenseReviewStatus with PENDING by default, APPROVED and REJECTED. Word form approval establishes no evidence about meaning. A sense also cannot approve a particular case or verb frame by itself.

The lexical_sense_review migration checks existing rows before changing the schema. Resolve null or blank references and blank glosses against source records before rollout. Existing senses start PENDING. PostgreSQL enforces required text and review states. Importers still need to verify the source and detect conflicting identities.

## Application policy

- Use the gloss for display. Keep verified variants and assessment-specific keys separate under ADR 001. Defer their storage design to the exercise review.
