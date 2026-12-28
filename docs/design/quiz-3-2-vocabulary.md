# Quizzes 3-2 and 3-3 · Starter vocabulary review

## Source check · December 28, 2026

The local Latin I Homework 2026–2027 packet, PDF page 348, left column, prints both study lists under the textbook page 147 heading. Visual inspection shows 14 entries per quiz in the same order. The extracted text from each heading through the last entry matches exactly after removing the quiz labels and trimming surrounding whitespace. Both copies come from the same packet. They supply one source of evidence.

Use one shared list with separate quiz sections. Keep textbook page 147 separate from the document locator, packet page 348. Packet page 147 itself is homework 3-9-8. The study lists supply citation forms and English wording. They do not establish actual quiz prompts, required answer variants or an instructor grading key.

## Parent-approved Latin-to-English practice policy · December 28

Accept any one valid English definition attested in the packet for the prompted use. A learner need not reproduce the entire list. A parenthetical English derivative alone does not establish a definition. Preserve the printed evidence separately from answer policy.

### Approved number and meaning distinctions · December 28

Keep two noun identities under [ADR 004](../decisions/004-lexical-subtypes.md). Position 1, *finis*, allows `BOTH` numbers. Position 2, *fines*, is `PLURAL_ONLY`. Preserve the packet wording “end, limit” and “boundaries, territory” respectively. Record the following practice answers as Parent guidance.

| Prompt visible to the learner | Accept any one |
| --- | --- |
| *finis* (singular) | end, conclusion |
| *fines* with a cue identifying the plural of *finis* | ends, limits |
| *fines* with a geographic cue | border, frontier |
| *fines* without a distinguishing cue | ends, limits, border, frontier |

A hidden source position cannot narrow the accepted answers. For uncued *fines*, test each alternative against prompts selected from either position. A correct answer alone does not demonstrate that the learner can distinguish the two meanings. Verified assessment keys remain separate under [ADR 001](../decisions/001-review-and-ingestion.md).

## Review before M2.2

| Source position | Evidence | Open issue |
| --- | --- | --- |
| 1 and 2 | The packet prints *finis* and *fines* separately with different meanings and a plural marking on the second entry. | Preserve both source positions. Parent approved nominative plural then genitive plural for *fines, finium*. |
| 10 | The packet labels *praeter* as both adverb and preposition with the accusative. | Parent approved one position with separate adverb and preposition links under [ADR 014](../decisions/014-curriculum-member-lexemes.md). Accept either printed definition for isolated recall. Verify the sense assignments before using contextual exercises. Only the preposition governs the accusative. |

Preserve printed spellings. Do not infer missing macrons, lexical classifications, separate senses or approved translations from punctuation. Follow [principal-part review](../decisions/012-principal-parts.md) and [gloss selection](../decisions/011-senses-and-glosses.md). The isolated review copy remains unavailable to practice.

## Retrieval check

The [synthetic integration test](../../apps/api/database/curriculum-provenance.integration.test.ts) follows a list member to a classified entry, resolves the list and dictionary citations, and applies the existing recall filter for each position. It verifies that unselected, pending and uncited glosses cannot supply answers. The synthetic records establish software behavior only.

## M2.2 · Private staging report

The local review database contains one shared list, 14 source positions, 15 unclassified Latin identities, 26 pending principal parts, 13 candidate senses and 17 pending English glosses. All 26 citations have source evidence. Position 10 preserves both readings and the full printed wording. Its two English terms remain in source text pending per-reading assignment. No parenthetical derivatives or Parent-only synonyms were entered as packet glosses.

The printed citation slots establish the order of forms. They do not establish every required Latin subtype property. The adapter leaves subtype rows absent instead of guessing irregularity, comparison availability, placement or other unsupported properties. The first two number restrictions remain approved design decisions for subtype completion. No verified identity links or student-facing approvals were created. The remaining review includes the candidate sense groupings, morphology and separate Parent answer policy.

The packet adapter remains pinned to the original extraction. The shared private importer also accepts new source profiles with distinct list keys and no unresolved lexical collisions. It checks the existing copy without replacing it. It does not reconcile subsequent revisions or automatically merge shared lexemes. The private database is `latin_tutor_ingestion` in Compose project `latin-tutor-ingestion`, on IPv4 loopback port 55439. To resume the existing cluster after stopping, use the same project and volume with the lab files.

```sh
DATABASE_DATABASE_NAME=latin_tutor_ingestion DATABASE_PORT=55439 docker compose -p latin-tutor-ingestion -f docker-compose.yml -f docker-compose.lab.yml up -d --wait database
bash ingestion/run-packet.sh --check
```

Back up the local adapter and database privately before moving workstations. Keep the source PDF, database dumps, credentials and private tools outside Git.

## M2.2 · Editorial review accepted for pending staging

The private report in `ingestion/packet-review.json` records the proposed classification, principal parts, sense keys, packet wording and dictionary link for each identity. It covers 11 nouns, one verb, two adverbs and one preposition. The 18 senses have 20 English gloss links. One printed term occurs under both readings at position 10. These are proposed school readings. Optional paradigm keys and declension subtypes remain unset. No generated forms have been verified.

- Positions 1 and 2 distinguish an endpoint from a limit of extent, and a territorial boundary from the territory enclosed. See [Lewis & Short, finis](https://www.alatius.com/ls/index.php?l=finis). The Parent answer table above still governs recall. The packet's singular limit and geographic territory do not enlarge that table.
- Position 3 treats both words as goodwill extended to someone. This interpretation of grace excludes elegance and religious meanings. See [gratia](https://www.alatius.com/ls/index.php?l=gratia). Position 8 groups the two attack verbs under one hostile action. See [oppugno](https://www.alatius.com/ls/index.php?l=oppugno).
- Position 10 has two prepositional senses, addition and exclusion, each governing the accusative. The adverbial exclusion is attested but rare. See [praeter I.B and II](https://www.alatius.com/ls/index.php?l=praeter). The packet gives no contextual example establishing instructor intent, so hold contextual drills. Keep both isolated answers. Reverse prompts for besides also admit [praeterea](https://www.alatius.com/ls/index.php?l=praeterea).
- Other positions keep one school meaning each. Gender follows the packet even where dictionaries document broader usage. BOTH means the lexical entry permits both numbers. It does not establish a safe plural translation for every sense.

The school source supplies the forms and English wording. Sense boundaries, regularity, number availability outside positions 1–2, prepositive placement and lack of comparison are editorial proposals for this scope. Parent accepted these assignments for staging. Independent golden examples and publication approval remain outstanding.
