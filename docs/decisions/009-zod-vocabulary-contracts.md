# 009 · Zod and canonical vocabulary imports

Accepted 2026-12-27. Use Zod 4 at TypeScript input boundaries, beginning with vocabulary. Adopt it incrementally as other endpoints change. Zod gives us inferred TypeScript types and field-level diagnostics in one definition. Handwritten guards would duplicate the contract. A JSON Schema validator alone would still require application checks for links and Latin subtype rules.

## Vocabulary v1

The public contract lives in [lib/contracts/vocabulary/import.ts](../../lib/contracts/vocabulary/import.ts). See the adjacent synthetic test for a complete example. Private adapters, reports and population tools stay in ignored ingestion/ per ADR 001. Keep input files outside the repository. Node 24 can run the local dry run with explicit TypeScript import extensions enabled for type checking.

```sh
node ingestion/validate-vocabulary.mjs < "$VOCABULARY_JSON"
```

A file represents one identified source, Latin entries and optionally one ordered curriculum list. Source provenance is required here. Ad hoc learning activities remain independent. Identify entries by sourceKey and lexemeKey, then scope senseKey and formKey to that entry. Keep keys stable across revisions. Identify lists by courseKey and listKey. Preserve each positive member ordinal, including repeated lexemes at different positions. Empty senseKeys means no explicit sense selection.

Use explicit subtype flags. Omit unknown optional fields. Missing required facts need review. Empty form and citation arrays mean none supplied. Preserve original text and macrons. Use NFC only when flagging duplicate analyses within an entry. Keep homographs and alternate analyses. Never infer the fourth citation role from its position.

Validation fails the batch on errors and reports zero-based paths. Correct structural errors and rerun to expose dependent checks. Success establishes internal consistency only. The persistence step must resolve source identities, course, paradigm and citation roles against trusted records, quarantine synthetic content and keep new senses and forms pending independent review. Source files cannot grant approval.

## Database checks

Retain versioned PostgreSQL checks on both feature columns. Use Zod's native JSON Schema export for the closed word-form bundle. Test it alongside the migrated constraint and Zod. The open inherent feature object also rejects application aliases of reserved columns. Cross-record refinements stay in TypeScript. Changes to persisted feature vocabulary require explicit schema review, migrations and parity tests.
