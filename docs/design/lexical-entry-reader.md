# Complete lexical-entry retrieval · M2.1.4.5

[LexicalEntryReader](../../lib/contracts/lexical/lexical-entry-reader.ts) exposes `findById(lexemeId)` for a Latin lexeme. The result distinguishes three cases.

| Status | Payload |
| --- | --- |
| FOUND | A validated entry with classification, senses and their glosses, principal parts paired with roles, and word forms |
| UNCLASSIFIED | The stored identity awaiting classification |
| NOT_FOUND | No matching Latin identity |

[createLexicalEntryReader](../../apps/api/database/lexical-entry-reader.ts) checks out one pool connection and runs a read-only repeatable-read transaction. Callers already holding a repeatable-read or serializable transaction can use `readLexicalEntryInTransaction` directly. They retain responsibility for its lifecycle.

A classified entry takes six reads regardless of the number of senses or parts. The reader batches glosses by lexeme and roles by part of speech. It includes empty collections, unreviewed records, rejected records and alternative analyses. The existing lexicalEntryV1 validator checks ownership, uniqueness and references before returning the result. Validation failures propagate to the caller.

Completeness describes retrieval of stored records. It implies no curriculum selection, source precedence, linguistic approval or exercise eligibility.
