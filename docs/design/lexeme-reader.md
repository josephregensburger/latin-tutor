# Lexeme retrieval and search · M2.1.4.1

[LexemeReader](../../lib/contracts/lexical/lexeme-reader.ts) is the domain interface. [createLexemeReader](../../apps/api/database/lexeme-reader.ts) accepts an existing PostgreSQL client, checked-out transaction client or pool. It owns no connection lifecycle and performs no writes.

| Operation | Result |
| --- | --- |
| findIdentityById | Latin identity with part of speech, or null |
| findById | FOUND with nested classification, UNCLASSIFIED with identity, or NOT_FOUND |
| search | One ordered page of matching Latin identities, including unclassified records |

Latin is the current scope. Other languages lie outside ID lookups and are rejected in search criteria. A missing subtype yields UNCLASSIFIED. Invalid stored fields cause validation errors so the caller can distinguish corrupt data from missing rows. A classified lookup reads the subtype, possessive details and sense-specific preposition government in one statement. Search avoids those joins.

Search defaults to exact case-sensitive spelling. NORMALIZED uses the existing Latin lemma search key. Both modes use equality and accept an optional partOfSpeech filter. Omitting the lemma browses the Latin lexicon. Page size defaults to 50 and accepts 1–200. Offset starts at zero. Results sort by database lemma collation, then part of speech and numeric ID for stable pagination on unchanged data.

```typescript
const reader = createLexemeReader(db);
const candidates = await reader.search({
  lemma: "jus",
  matchMode: "NORMALIZED",
  partOfSpeech: "NOUN",
});
```

Preserve every homograph across pages. No source precedence, curriculum preference, exercise eligibility or answer policy is applied here. Identity resolution still uses its dedicated unpaginated lookup to avoid overlooking competing candidates.
