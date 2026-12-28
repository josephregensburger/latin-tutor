# 015 · OpenAPI for ingestion

Parent requested OpenAPI for ingestion. Use [OpenAPI 3.1.1](https://spec.openapis.org/oas/v3.1.1.html) for the initial contract. This version supports the JSON Schema 2020-12 output from the existing Zod contracts. It avoids duplicating the vocabulary schemas in handwritten API documentation.

Generate [ingestion.json](../openapi/ingestion.json) with `node scripts/emit-ingestion-openapi.mjs`. The tests compare the generated document with the checked-in copy, resolve local references and check the handler. Validate the file independently with `openapi-spec-validator docs/openapi/ingestion.json` after contract changes. Use synthetic examples only.

The initial operation validates v1–v3 vocabulary batches and returns counts or field-level issues. Some checks, including ownership of gloss selections and noun citation order, require runtime validation. A structurally valid batch still needs source and linguistic review. The route is private, disabled by default and unavailable in production. Its development token is separate from practice credentials.

Keep population tools local under ignored ingestion/. Document any future write operation, including ownership, conflict behavior and retry guarantees, before enabling it. The source-specific packet adapter accepts incomplete evidence for isolated review and does not call the API or assert a complete classification.
