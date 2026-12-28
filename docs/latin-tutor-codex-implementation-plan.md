# Latin Tutor — Codex Implementation Plan

**Version:** 0.2 — aligned with project charter v0.2, roadmap.md and AGENTS.md  
**Proposed execution window:** December 26, 2026 – January 3, 2027<br>
**Status:** Approved working backlog. See [implementation status](implementation-status.md) for verification evidence.  
**Goal:** Deliver a useful local Latin I practice application for Student by January 3, 2027, before the semester starts January 4.<br>
**Working estimate:** 16–25 focused hours with Codex assistance; actual effort depends on existing code, source availability, and linguistic review. Dates are targets, not commitments.

## 0. Instructions for Codex

Treat this document as the implementation backlog and acceptance checklist, not a request to implement everything at once.

1. Inspect the repository, AGENTS.md, current project charter, roadmap.md, implementation status, lockfiles, available database/container setup, and supplied design artifacts. The charter governs scope, roadmap governs release priorities, and this file governs the task backlog. Report existing functionality and any conflicting assumptions before changing code. Reuse the existing stack; do not scaffold a second application.
2. Work on one milestone or task ID at a time. Prefer small, reversible commits and tested vertical slices. Do not claim any item complete without its verification evidence.
3. Keep the implementation TypeScript, PostgreSQL, Prisma and Docker aligned. Choose UI/framework only if none exists; ask Parent before major architectural changes. Pin versions. Prefer simple deterministic code to runtime AI calls.
4. Use an isolated development database/compose project. Never reset, migrate or overwrite a non-development database, alter shared reverse-proxy/DNS settings, or publish externally without explicit authorization. Never commit tokens, passwords or school documents containing unnecessary personal information.
5. At every checkpoint report: tasks completed, files changed, commands/tests and results, limitations, next task ID and any decision needed. Maintain a concise progress log in the repository, e.g. docs/implementation-status.md. Update checklist statuses only when demonstrated.
6. Where an artifact or source is missing, report that explicitly. Synthetic test fixtures must be labeled and cannot be presented as school curriculum. Never fabricate school quiz questions, scores, vocabulary lists or answer keys.
7. Leave an executable default path at each gate. A partially complete milestone must not break previously working functionality.

## 1. Architectural decisions and boundaries

- Single PostgreSQL database. Shared lexical, morphology, curriculum, template and competency data. A simple Person table with a test-user designation and required personId on each practice assessment/session. Responses inherit ownership via assessment. Derive statistics from that person's records; exclude test accounts from aggregate educational reporting. Enforce owner scope server-side; no multi-tenancy, classroom management, learner profile or enrollment abstraction for MVP.
- Local-only app; separate person identity from credentials. Use basic appropriate server-side authentication/session ownership (existing solution first), with parent/admin access explicitly authorized, not an arbitrary request parameter. A development-only profile switch is acceptable for a local prototype, not for release on a shared LAN. No test history may change Student's practice or mastery.
- Preserve the existing lexical schema draft and the merged curriculum schema as design inputs, not validated migrations. Reconcile overlap with current code and apply [ADR 004](decisions/004-lexical-subtypes.md) to the lexical draft and its feature checks. Allow new JSONB fields solely for lexeme.inherent_features and word_form.features; implement versioned pg_jsonschema CHECK constraints and native composite uniqueness from the companion SQL. Verify extension availability in development, shadow and intended deployment databases; if unavailable, report blocker rather than silently omit constraints.
- Store school specifications separately from generated assessment instances and learner evidence. Preserve school source identifiers, page references, original supplied prompts and coverage status. Missing school data is unknown, not zero. Shared curriculum lists are referenced, not copied per quiz.
- Preserve independent dimensions: competency/content, Bloom cognitive process, knowledge type, exercise format, difficulty, learning mode, confidence and correctness/assistance. Do not infer mastery from recall alone or penalize response time. Keep raw histories before adding statistical mastery estimates.
- Deterministic generation and grading where reliable; seeded random sampling within approved content. Contextual morphology may be ambiguous: return admissible analyses, accept valid alternatives, and distinguish exact forms from normalization policies. Preserve macrons in stored/displayed data; make spelling normalization explicit and tested. Store generated item snapshots (structured relational columns/rows or versioned references), accepted answers, generator/template version and seed to preserve reproducibility. No additional generic JSONB.
- Start with school-approved glosses, principal-part convention (perfect passive participle where expected), and taught material. Curated examples and narrowly scoped rules precede generalized sentence generation.
- Frontend: one mobile-first responsive website in ordinary browsers (iPhone/iPad Safari and desktop). No separate mobile app, PWA, service worker, offline functionality or push notifications. Use the same backend, authenticated identity and server-side session history across devices. Accessible, uncluttered, keyboard and touch friendly; large touch targets, scalable text/browser zoom, no hover-only controls, adaptive paradigm layouts (logical sections or labeled table scrolling when necessary), obvious uncertainty control, readable feedback. Preserve all supported exercise functionality at every screen size. Prefer short sessions; no unnecessary timed pressure. Codex may choose routine layout/component details within the charter; responsiveness is an acceptance criterion for every frontend task, not a separate milestone.

## 2. Milestones, tasks and acceptance gates

Release acceptance depends on demonstrated software behavior, linguistic correctness, reliability, privacy and curriculum alignment. Evaluate proficiency, mastery and school performance over time. No learner score, improvement or demonstration of mastery is required for release.

P0 = mandatory for a worthwhile verified release; P1 = preferred MVP scope if time permits. M1–M3 establish the first usable vertical slice; M6 mandatory safeguards apply even if M4/M5 are deferred. Check tasks only after verification.

### M1 — Foundation (P0; target Dec 26–28; 2–3 h)

**Goal:** Establish a repeatable dev environment and validate the initial persistence model.

- [x] M1.1 Inspect project; document chosen stack, run commands, existing capabilities and actual inputs.
- [x] M1.2 Establish TypeScript build, linter/test runner, environment sample (no secrets), local Docker Compose app + PostgreSQL, health check, README quick start and isolated test database.
- [x] M1.3 Reconcile curriculum and lexical Prisma draft with existing schema. Add Person and minimal assessment/session/item/response models. All assessment instances require personId; response ownership derives from assessment. Model confidence, assistance/mode and timestamps separately. Add appropriate indexes and constraints. Include shared [learning activities](decisions/005-learning-activities.md), ordered steps, competency links and optional school section links. Keep purpose, format and mode independent.
- [x] M1.4 Review pg_jsonschema companion SQL, validate schema with pinned Prisma CLI, migrate clean development DB including native SQL, and test that malformed feature bundles and duplicate identical analyses fail. No production migrations.
- [x] M1.5 Seed two development identities (Parent marked test; Student initially clean) and minimal explicitly labeled fixture content; implement owner-scoped assessment read/write service.

**Gate M1:** documented clean local startup; migration and seed succeed, malformed JSONB rejected; smoke tests create/read assessment for correct person and reject cross-person access. No learner-facing data imported yet unless verified. If extension installation blocks DB work, flag it and continue pure morphology tests in isolation; do not call M1 complete.

### M2 — Lexical and morphology foundation (P0; target Dec 29; 3–5 h)

**Goal:** Implement a narrow validated set of linguistic operations that can serve multiple exercise types.

- [ ] M2.1 Define repository/service contracts using earlier TypeScript interfaces as references. Separate lemma, sense, principal parts, forms and feature bundles. Verify school conventions and sources.
- [ ] M2.2 Import one complete, verified early-quarter vocabulary list (e.g. textbook p147 if source is available) and a small set of verified existing vocabulary for foundational drills; preserve list and source IDs, deduplicate identities, retain order and approved glosses. Make ingestion idempotent: validate source and feature structure, maintain stable IDs and order, report unresolved/duplicate/invalid rows and reasons rather than silently discard them. Test re-import of the same list and missing/malformed records. Missing actual lists remain a blocker for curriculum-aligned sessions; fixture-only sessions can still run.
- [ ] M2.3 Implement a narrow bidirectional morphology service: lookup form -> all compatible analyses and lexeme/features -> known or deterministically generated form(s). Start with the regular paradigms and pronouns required by verified starter content; unsupported cases return explicit unsupported status rather than guessing. Support dictionary forms/principal parts and relevant stems.
- [ ] M2.4 Curate independently reviewed golden test cases (positive, negative, ambiguous form, macrons, duplicate senses, unsupported paradigm); preserve provenance/review status, assert exact output and round-trip where meaningful. Do not generate expected golden answers from the code under test.
- [ ] M2.5 Add seeded deterministic item sampling and grading contracts for vocabulary and morphology. Store source/lexeme/form references and answer-policy version.

**Gate M2:** repeatable test results; idempotent import with actual accepted/rejected counts and reasons; independently reviewed starter forms and golden tests; identical seeds/inputs reproducible; ambiguous analysis isn't silently treated as unique. Report actual coverage, source gaps and exclusions.

### M3 — First working tutor (P0; target Dec 30; 3–4 h)

**Goal:** The first user-facing vertical slice, independently useful even if later milestones slip.

- [ ] M3.1 Implement mobile-first one-question-at-a-time responsive webpage: login as person, choose available vocabulary list or drill, display prompts, type/select response, select explicitly unsure, submit, and see useful correction. Provide an obvious start/resume route with minimal navigation; adapt to tablet and desktop.
- [ ] M3.2 Connect real lexical recall (both directions as appropriate to gloss policy), principal parts and word-form production/parsing supported by M2. Start with deterministic matching and documented accepted variants.
- [ ] M3.3 Add a minimal practice/assessment session with item snapshots, response records, correct/incorrect/uncertain status, confidence, mode/assistance, timestamps and summary. On reload, previous completed responses remain visible, and pending session can resume. Persist authoritative state server-side so the same authenticated person can start on a phone and resume on an iPad or desktop, preserving served items, responses, and pending item state. Avoid double-submit duplicate rows, including across two devices.
- [ ] M3.4 Smoke-test end to end as Parent with a separate clean Student history; verify persistence after app restart and deny cross-person requests.
- [ ] M3.5 Implement guided feedback and independent practice; preserve mode distinctions. The other two modes may be finished at M5. Verify responsive phone, tablet and desktop viewport layouts; keyboard/touch controls, zoom/larger text, Latin/macron readability, feedback and uncertainty without hover or color-only cues. Test session continuation across two independent browser contexts with the same authenticated identity; distinguish viewport emulation from physical-device testing. Use a reviewed lesson for targeted remediation and check independent transfer.

- [ ] M3.6 Verify bounded early-quarter practice with reviewed prompts and independent answer keys. Use a test identity and scripted responses. Trace coverage to the homework PDF.
  - Quiz 3-2 — test reviewed vocabulary in both directions.
  - Quiz 3-1 — decline and translate pronouns. Test Latin form to case and English translation, and English cue to case and Latin form. Grade the two components independently.
  - HW 3-2-1 (p. 133) — apply both directions to reviewed pronoun phrases. Disambiguate prompts or accept verified alternatives.
  - Exercise correct, incorrect, alternate valid and unsure responses. Verify component-specific explanations, a targeted follow-up after a demonstrated error, and separate storage of correctness, confidence, uncertainty, assistance and timestamps. Withhold unsupported free-form judgments.

**Gate M3 — first usable vertical slice.** Pass M3.6 and verify that the tutor serves reviewed vocabulary and morphology practice, provides feedback and a summary, restores history after restart and on a second authenticated device, and leaves other accounts unaffected. Demonstrate usable phone/tablet/desktop viewport layouts. If school material is missing, this is a clearly marked prototype using fixtures, not a school-aligned tutor. M6 mandatory safeguards must pass before any learner-facing release.

### R2 follow-up outside the R1 gate

#### [Lessons](design/lessons.md)

- [ ] R2.L1 Review the Lesson contract, legacy sentence links and person-owned session storage. Test required phase order and version preservation.
- [ ] R2.L2 Deliver step-by-step tutor demonstrations followed by student-led practice with rule-based guidance. Verify that the lesson works without a model.
- [ ] R2.L3 Deliver fresh independent exercises. Verify that the API withholds assistance until submission and reports independent evidence separately.
- [ ] R2.L4 Exercise all three phases end to end, including resume after restart, duplicate submissions, owner isolation and read-only Parent review.
- [ ] R2.L5 Evaluate optional LLM guidance for Guided steps. Review privacy and fallback behavior before integration. Verify that Independent blocks model assistance.

#### Sentence translation

Sentence translation includes HW 3-3-2 (p. 135) guided translation in both directions, reflexive reference and a reviewed possessive contrast, plus HW 3-4-3 (p. 137) English-to-Latin construction and agreement checks. Review Parent's sentence-tree work before choosing a representation. At R2 planning, assess whether sentence analysis and translation checks warrant a dedicated service alongside the existing Latin NLP service. R1 requires no translation service or integration.

### M4 — Paradigms and understanding (P1; target Dec 31; 3–5 h)

**Goal:** Expand from recall into structured grammatical understanding; keep content bounded.

- [ ] M4.1 Implement reusable paradigm UI with cell-level grading and feedback. On narrow screens, use logical sections, stacked rows or clearly labeled table scrolling regions as needed; retain labels, all supported cells and feedback. Test zoom and touch/keyboard input. Conjugation fixes tense/voice/mood and varies person/number; synopsis fixes person/number/voice/mood and varies tense; declension varies case/number with controlled gender where applicable.
- [ ] M4.2 Populate a small verified subset of pronoun/noun declensions and verb paradigms, initially including forms appropriate to early Q3 and previously taught material. Six-tense synopsis is only enabled for verified supported verbs/voices. Validate ambiguous and per-cell results.
- [ ] M4.3 Run the retained Experiment 01: five familiar human subject nouns × five suitable transitive verbs; attempt 25 paired combinations (max 50 target sentences), with shared context establishing a distinct antecedent where needed. Generate present-active singular reflexive vs non-reflexive pairs via deterministic realization and explicit semantic constraints. Retain seed/inputs/rejection reasons, manually review every accepted pair, report yield and findings. If all 25 cannot be reviewed now, only reviewed pairs are eligible for students; mark incomplete experiment honestly. Reject invalid/unclear/unreviewed pairs.
- [ ] M4.4 Integrate at least one curated contrast (reflexive vs nonreflexive) with worked example, explicit distinction/diagnostic cue, near contrast and independent discrimination. If time remains, add possessive vs nonreflexive possessive and case/function. Use validated existing contrast catalog and review. Support a structured exploration without requiring a scheduled assignment.
- [ ] M4.5 Extend M3.6 with one or two additional curated parsing tasks or word and phrase translation drills; grade only objectively supported components. Do not pretend deterministic matching can grade arbitrary translation.

**Gate M4:** verified paradigm cells independently assessed, at least one contrast taught and tested in unambiguous context, reviewed pairs only, documented test results. Record experiment findings and any schema changes required; defer ontology/corpus expansion.

### M5 — Curriculum alignment and learning modes (P1; target Jan 1; 3–4 h)

**Goal:** Differentiate school quiz readiness and conceptual understanding without creating parallel systems.

- [ ] M5.1 Seed the source-backed third-quarter schedule and activity metadata from supplied syllabus/homework/quiz materials. Prioritize the first 10 instructional days and verified relevant lists; record import completeness. Ensure quiz 3-2/3-3 share page-147 list and distinguish day versus assignment number.
- [ ] M5.2 Map activity sections to drill types and competencies using source-backed task demands; store Bloom and knowledge dimensions independently. Distinguish quiz study specifications from actual homework prompts. Implement no fabricated assessment questions.
- [ ] M5.3 Add practice selector by instructional day / upcoming quiz / homework concept. Do not introduce unlearned material unless explicit preview. Support separate recall-focused and conceptual practice; selected items still share engine and persistence. Use reviewed prerequisites and person-scoped evidence for deterministic recommendations. Keep unassessed skills distinct from demonstrated gaps.
- [ ] M5.4 Complete four modes in narrow form: Learn (worked examples, explanations), Guided (hints and scaffolding), Independent (no hints before response; feedback after response), Exam (no hints; feedback when complete). Track assistance independent of correctness. Do not infer unassisted proficiency from guided success.
- [ ] M5.5 Offer selectable brief mobile sessions (e.g. 3–5 minutes, not timed) as well as a mixed session (around 20 minutes, not a timer): 5 recall items, 5 morphology items, one paradigm, 4 discrimination items, 1–2 supported guided/context tasks. If any exercise family is unsupported, use eligible substitutes and report missing coverage; no fake completeness. Keep basic selection straightforward; sophisticated adaptive algorithms are deferred.

**Gate M5:** early-quarter practice is source-traceable, school readiness and concept practice are distinguishable, four modes behave appropriately, and a mixed session can be completed. Report how many days/lists/activities have actually been imported.

### M6 — Dogfooding, local deployment and release (P0 for any learner-facing release; target Jan 2–3; 2–4 h)

**Goal:** Release a stable educational tool, not merely a working demo.

- [ ] M6.1 Parent completes independent and guided sessions using test identity; verify summaries and persistence. Track faulty or awkward exercises separately from learner mistakes; fix or quarantine them.
- [ ] M6.2 Test two-person isolation with separate sessions (including direct request attempts against someone else's assessment IDs); verify that Parent's responses and selection history never affect Student. Check test-user exclusion from aggregate statistics.
- [ ] M6.3 Run unit, migration/integration and end-to-end tests; validate app build, browser zoom/larger text, keyboard and touch navigation, phone/tablet/desktop viewports, paradigm layouts where implemented, and cross-device continuation. Test actual iPhone/iPad Safari when available; if unavailable, disclose physical-device compatibility has not been verified and request owner verification. Document actual coverage and remaining defects; do not claim emulation is physical-device testing.
- [ ] M6.4 Prepare local Docker release config and documented PostgreSQL persistence, backup/restore, health checks and rollback. Reuse existing Debian lab environment and internal HTTPS/reverse proxy only when explicitly approved. No externally exposed service. Verify credentials/session isolation before shared-LAN release; keep dev DB separate. Have Parent approve and execute any infrastructure change or explicitly authorize it.
- [ ] M6.5 Create a short parent/operator quick start, Student's clean account verification, release notes and backlog. Confirm no test answers or fabricated school data in his record.

**Gate M6:** all implemented P0 gates verified; owner-approved, authenticated local release smoke-tested with backup/restore and rollback evidence, reviewed content, person isolation, accessible responsive browser flow and persistent cross-device history. Replay a short session with a test account and verify feedback and history against expected results. If deployment, data correctness, access isolation or required safeguards are unverified, report a blocker rather than claim release. If M4/M5 are partial, call it a limited release rather than a full preferred MVP. Report real iPhone/iPad testing status explicitly.

## 3. Variable availability / scope control

- If only 30–60 minutes are available: pick one smallest unfinished subtask; leave a test/checkpoint and progress note.
- If 1–2 hours: aim to finish one testable service, UI slice or content import. Do not start a speculative infrastructure project.
- If several hours: finish the next milestone gate. Never skip gating checks to catch up to dates.
- **Minimum worthwhile release:** M1–M3 including M3.6 plus M6's security, reviewed-content, persistence and deployment checks. It delivers school-aligned vocabulary/form practice if source data is present. Defer the larger paradigm UI, expanded concept catalog and most curriculum ingestion if needed. Do not defer user isolation, correctness, mobile responsiveness, accessibility or persistent cross-device session continuity.
- **Preferred release:** complete M1–M6 with bounded morphology, early-quarter content, paradigms and initial conceptual contrast. Add useful breadth only after the vertical slice works.
- **Recovery:** incomplete extension/setup -> continue pure unit tests, resolve before migration; missing source -> ask for exact pages and use labeled fixtures for tests; weak generator yield -> curate reviewed examples instead of forcing arbitrary combinations; broken test -> fix before moving on.

## 4. Not MVP blockers

Full quarter content ingestion and complete Latin morphology coverage; unrestricted stochastic generation; comprehensive corpus integration; local LLM selection/inference, AI gateway, pgvector; free-form translation scoring; elaborate dashboard or mastery estimation; sophisticated adaptive/40-40-20 sampling and spaced repetition; role hierarchies, multitenancy or classroom features; new lab infrastructure and public access; native apps, PWA installation, service workers, offline practice and notifications. Preserve evidence/metadata for later needs, but do not start a separate mobile workstream.

## 5. Existing artifacts to provide alongside this plan

The plan references existing saved design artifacts. Parent should copy/download the relevant files into the repository (e.g. docs/design/) or attach them in the Codex task. Do not assume Codex has access to this conversation or Library. These are references, not final production definitions; reconcile with code and latest decisions.

| Artifact | Use |
|---|---|
| AGENTS.md | Repository-wide development, security and testing instructions (place at root) |
| latin-tutor-project-charter.md (v0.2) | Purpose, latest approved-scope proposals and mobile-first web requirements |
| roadmap.md | Release sequencing, P0/P1 boundaries, future stages |
| latin-tutor-schema-curriculum-draft.prisma | M1 merged lexical/curriculum baseline; add Person and learner-specific assessment records |
| latin-tutor-lexical-schema.prisma | Earlier lexical-only design, for comparison rather than a second schema |
| latin-tutor-jsonschema-constraints.sql | M1 native extension/constraints; review with actual schema |
| latin-tutor-lexical-mvp-scope.md | M1–M2 lexical boundaries and validation |
| latin-tutor-types.ts | M2–M3 exercise contracts |
| latin-tutor-independent-dimensions.md | M2–M5 pedagogical dimensions |
| latin-tutor-vocabulary-morphology-drills.md | M2–M3 drill definitions |
| latin-tutor-generator-process.md | M2/M4 constrained generator |
| latin-tutor-morphology-experiment-01.md | M4 experiment and review protocol |
| latin-tutor-concept-contrast.ts | M4 contrast type |
| latin-tutor-q3-contrast-catalog.ts | M4 concept examples |
| latin-tutor-q3-case-functions.md | M4 case/function reference |
| latin-tutor-instructional-sequence.md | M4–M5 guided instruction |
| latin-tutor-q3-schedule.md | M5 instructional schedule |
| latin-tutor-q3-quiz-analysis.md | M5 quiz study specifications/priority |
| latin-tutor-q3-homework-analysis.md | M5 homework objective analysis |
| latin-tutor-capability-priorities.md | Overall build priority |
| latin-tutor-example-practice-session.md | M5 session composition |
| latin-tutor-version-plan.md | Release boundaries |
| latin-tutor-external-sources.md | Evaluate source authority/licensing when importing content |

Also provide the original authorized syllabus, quiz specification packet, homework packet and actual vocabulary/principal-part source pages as needed. Analysis files alone may omit the full data.

## 6. Initial prompt to give Codex

> Read AGENTS.md, the current project charter, roadmap.md, this implementation plan, implementation status if present, and the supplied design artifacts, then inspect the existing repository and its instructions. Start only with Milestone M1. First summarize existing state, identify missing inputs or deviations, propose the smallest viable foundation and checks, then implement the approved/clearly scoped tasks against an isolated development environment. Do not add unrelated infrastructure, migrate production or assume prior work has been completed. Validate each task, maintain the progress log, and stop at the milestone gate with evidence and the next task ID. Keep the person-specific assessment records simple and shared data in one PostgreSQL database.

For subsequent sessions:

> Read the plan, roadmap, charter and implementation status, inspect the latest changes and test results, and resume at the first incomplete required task in the current scoped release. Work within the current milestone and stop at its verified gate. Report blockers and changed assumptions; do not silently increase scope.

