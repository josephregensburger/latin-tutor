# Principal-part retrieval · M2.1.4.3

[PrincipalPartReader](../../lib/contracts/lexical/principal-part-reader.ts) reads Latin citations and role definitions. [createPrincipalPartReader](../../apps/api/database/principal-part-reader.ts) uses a caller-owned PostgreSQL client, transaction client or pool.

| Operation | Result |
| --- | --- |
| findPartsByLexeme | All recorded parts in ascending ordinal order |
| findPartByRole | A lexeme's citation for a grammatical role |
| findPartByOrdinal | A lexeme's citation at a one-based position |
| findRoleById | A role definition |
| findRolesByPartOfSpeech | Latin role definitions ordered by code |

For a course noun, the caller can ask for the second part by position or the genitive singular by role. The reader follows stored ordinals. It never assigns a grammatical meaning to a position or fills gaps.

Single lookups return null when no matching Latin row exists. Lists return an empty array when there are no matches. Explicit UNKNOWN, UNAVAILABLE and NOT_APPLICABLE rows retain their status. Each part carries its own review state, optional word-form link and citations in source-row ID order. Neither source order nor role code order implies precedence.
