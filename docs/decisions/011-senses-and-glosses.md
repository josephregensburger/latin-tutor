# 011 · Lexical senses, glosses and curriculum selections

A LexicalSense identifies one meaning of a lexeme. Its label and definition are optional during review. A LexicalGloss identifies one translation in a specified language. The same text can represent distinct senses. Never infer sense identity from matching text, split a citation on punctuation or merge meanings automatically.

Store a single exact spelling per sense and language with multiple citations. LexicalSenseSource and LexicalGlossSource attach independent citations, including a SourceDocument when known. A citation alone can preserve legacy evidence. Recorded school authority belongs to the curriculum and answer policy. No source grants automatic approval. Later work may attach external identities and ontology concepts without changing local sense IDs.

Each table has its own review status and defaults to PENDING. The recall filter requires APPROVED on both entities, evidence for both, a matching sense and a known target language. For school recall, pass the selections of the current list member. Select glosses only through an existing selected sense. A sense without selected glosses remains available for curriculum planning but does not establish prescribed wording. Do not fall back to external glosses when school evidence is missing. Verified assessment keys remain authoritative under ADR 001.

## Migration

The lexical_gloss migration copies existing glosses with language und and PENDING status. Confirm language and review the gloss separately. Old source references are copied to both attestation tables. Existing sense IDs and decisions remain intact. Original columns are read-only for verification and rollback planning. Removing them requires a later migration. Back up any persistent database before deployment. Restore the matching backup and application together if rollback is required.

## Import version 2

Each document attests to the senses and glosses it supplies. Send further sources in separate documents for later reconciliation. Each sense has its own senseKey, sourceReference, optional label and definition, and a glosses array which may be empty. Each gloss has a sense-local glossKey, languageCode, gloss and sourceReference. Each list member includes senseKeys and glossSelections. A selection pairs a senseKey with a glossKey. See the synthetic tests in lib/contracts/vocabulary/import.test.ts.

Version 1 remains readable. Its single gloss carries no language, so the adapter must establish one before exercise use. The private dry run validates either format. Persistent identity reconciliation, trusted-source policies and ontology linkage remain future work.
