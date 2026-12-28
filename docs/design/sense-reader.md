# Sense and gloss retrieval · M2.1.4.2

[SenseReader](../../lib/contracts/lexical/sense-reader.ts) reads senses and glosses attached to Latin lexemes. [createSenseReader](../../apps/api/database/sense-reader.ts) accepts a PostgreSQL client, transaction client or pool. Each call runs one read-only statement.

| Operation | Result |
| --- | --- |
| findSenseById | One sense or null |
| findGlossById | One gloss or null |
| findSensesByLexeme | All senses in numeric ID order, including incomplete records |
| findGlossesBySense | All glosses for a sense, optionally filtered by language and gloss review status |
| searchGlosses | One page of exact, case-sensitive wording matches across senses with the same optional filters |

Gloss lists sort by language, sense ID and gloss ID. Search defaults to 50 rows and offset zero, with a maximum of 200 rows. Missing or out-of-scope parents yield empty lists.

Each record retains its own citations in citation ID order. A reference can stand alone without a document. An approved gloss can belong to a pending sense. Callers must apply exercise eligibility and curriculum precedence separately. The order of results carries no authority.
