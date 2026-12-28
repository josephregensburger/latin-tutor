# Latin Tutor — Product and Engineering Roadmap

**Version:** 0.2 · December 26, 2026<br>
**Planning baseline:** December 26, 2026  
**Owner:** Parent<br>
**Primary learner:** Student (Latin I)<br>
**Status:** M1 local foundation checks passed. M2.2 packet page 348 staged privately. Reviewed classifications and senses staged as pending. Answer checks remain open.<br>
**Initial target:** A verified, private MVP by Sunday, January 3, 2027. The semester starts Monday, January 4.

## Earlier checkpoint · Home lab deployment rehearsal

See the [implementation status](implementation-status.md) for prior rehearsal results. The goal is to reproduce the local build from GitHub and verify connectivity on the home lab. Keep access restricted to the test client. Student access waits for M6.

1. Review the working tree on `feat/q3dev`, run checks and commit all intended changes. Exclude secrets, private school materials, learner data and local ingestion tooling.
2. Push the branch to GitHub and record its commit SHA. Clone or fast-forward the home lab checkout and verify the same SHA.
3. Confirm the target host, checkout path, credentials, port availability and existing volumes. Document rollback and protect existing data before starting the [Compose stack](../README.md).
4. Confirm the intended client can reach web. Check web-to-PostgreSQL and web-to-NLP DNS and health, model readiness, database loopback binding and NLP isolation. Restart, repeat the checks and confirm data persists.
5. Record results and any manual fixes in the [handoff](implementation-status.md). Reassess the January 3 target after the rehearsal and the PostgreSQL extension check.

## Release path

Release acceptance depends on demonstrated software behavior, linguistic correctness, reliability, privacy and curriculum alignment. Evaluate proficiency, mastery and school performance over time. No learner score, improvement or demonstration of mastery is required for release.

| Milestone | Current state | Evidence needed to advance |
|---|---|---|
| M1 Foundation | 5 of 5 passed locally | Validated schema, isolated migrations and server-enforced ownership |
| M2 Lexicon and morphology | In progress | Import one verified school list and pass independently reviewed morphology tests |
| M3 First working tutor | Pending | Verify persistence and targeted feedback in Guided and Independent sessions, including the [bidirectional pronoun exercise](design/hw-3-2-1-pronouns.md) |
| M4 Paradigms and understanding | Preferred | Verify paradigm drills and transfer to unfamiliar examples |
| M5 Curriculum and modes | Preferred | Check source-linked activities, scaffolding and deferred exam feedback |
| M6 Release | Required for Student access | Verify authentication, access isolation, accessibility, backup, restore and private deployment |

Prioritize M1–M3 and M6 if time is short. Parent reviews the demonstrated scope before release. The original estimates below exclude the added rehearsal and are not estimates of remaining work.

### Early quiz coverage

Parent identified Quizzes 3-1 and 3-2 as the first practice targets, covering roughly two weeks of preparation.

| Quiz | Practice focus |
|---|---|
| 3-1 | [Decline and translate ego, nōs, tū, vōs](design/quiz-3-1-pronouns.md) |
| 3-2 and 3-3 | [Shared vocabulary list, textbook page 147](design/quiz-3-2-vocabulary.md) |
| 3-4 and 3-5 | Vocabulary only |
| 3-6 | Decline ipse, ipsa, ipsum |
| 3-7 | Decline is, ea, id |
| 3-8 | Vocabulary only |

### Approved release sequence

- **R1 — Vocabulary and declension practice.** Quiz vocabulary from Latin to English and English to Latin. Given a Latin form, identify its case and translate it. Given an English cue, identify the case and produce the Latin form. Start with Quizzes 3-1 and 3-2. Use phrase-level cues to resolve ambiguity.
- **R2 — Sentence translation.** Include sentence-level work from HW 3-3-2 and 3-4-3. Review Parent's sentence-tree methods before selecting a representation. Evaluate a dedicated translation service during R2 planning. No date set.
- **R2 — [Lessons](design/lessons.md).** Introduce reusable interactive Lessons with three phases. The tutor demonstrates each step, the student practices with rule-based or LLM guidance, then the student completes unaided quiz-style exercises.

Parent supplied HW 3-4-3 Q1 for English-to-Latin translation.

> The pretty girl is pleasing to herself but not to us

Preserve this prompt for a reviewed exercise on adjective agreement, reflexive reference and the two dative complements. No answer key has been verified.

## 1. Product direction

Help Student develop durable Latin understanding and prepare for school assessments without replacing classroom instruction. Achieve this through a single shared exercise engine that supports two complementary objectives:

- **Assessment readiness:** recall assigned vocabulary, principal parts and forms; practice quiz-like tasks and paradigms.
- **Conceptual mastery:** identify grammatical functions, distinguish confusable concepts, explain diagnostic cues and apply knowledge to unfamiliar reviewed examples.

The near-term goal is a reliable educational feedback loop, not comprehensive Latin coverage or an AI tutor. Start with deterministic exercises and trustworthy learner evidence; expand capabilities only as demonstrated needs justify them.

## 2. How to use this roadmap

This is the release-level sequence, not a duplicate task backlog.

| Document | Responsibility |
|---|---|
| Project charter (v0.2) | Purpose, scope, architectural decisions and acceptance criteria |
| AGENTS.md | Persistent development, testing, privacy and handoff instructions |
| Codex implementation plan | Detailed task IDs M1.1–M6.5, proposed time estimates and milestone gates |
| This roadmap | Release priorities, dependencies, capability progression and exit criteria |
| Implementation status | Verified completion, blockers, actual coverage, decisions and next task |

Treat dates as flexible targets. Inspect the repository and actual progress before doing work. Follow the most recent explicit owner decisions; reconcile contradictory drafts rather than silently overriding them. Do not mark any milestone or release complete until its gate is demonstrated.

Priority definitions:

- **P0:** required for a worthwhile, verified initial release.
- **P1:** preferred initial MVP scope; may be deferred if availability is limited.
- **Later:** not a blocker for MVP; revisit after the learner uses the first release.

## 3. Release overview

| Release | Target window | Main outcome |
|---|---|---|
| MVP / v1.0 | Dec 26, 2026 – Jan 3, 2027 | R1 bidirectional vocabulary and declension/translation drills with persisted individual history |
| v1.1 | Jan–Feb 2027 (proposed) | Expand verified curriculum coverage, competency reporting and evidence-based practice selection |
| v2 | Longer-term; no committed date | Evaluate AI-assisted instruction and contextual generation; extend carefully into higher cognitive tasks |
| Beyond v2 | Opportunity-led | Additional languages and optional integrations where justified |

A limited initial release is acceptable if it satisfies all P0 safeguards. Call it a limited release and document what is missing rather than label it the full preferred MVP.

## 4. MVP / v1.0 — detailed roadmap

### 4.1 Architectural and educational guardrails (all milestones)

- Preserve the [future read-only home lab reporting design](decisions/002-home-lab-reporting.md) while keeping the tutor independent of the reporting server.

- TypeScript, PostgreSQL, Prisma and Docker. Reuse existing repository conventions and home-lab infrastructure. No new frontend framework or database topology without an actual need.
- One shared database and simple Person identity with a test-user designation. Each practice assessment/session must have personId; responses inherit ownership. Parent's dogfooding must not alter Student's learning record, derived state or item selection. Test users are excluded from aggregate educational reporting.
- Relational data by default. New JSONB fields only for lexeme.inherent_features and word_form.features, with version-controlled pg_jsonschema CHECK constraints and native PostgreSQL integrity constraints preserved in migrations. No silent relaxation of these safeguards.
- Distinguish lexical identity, senses, forms, principal parts and grammatical features; allow multiple valid analyses of the same spelling. No passing off unsupported forms as valid.
- Separate curriculum specifications, supplied school prompts, tutor-generated instances and learner evidence. Do not invent school data; missing values remain unknown. Preserve provenance, item/answer snapshots or immutable versions, and reproducible inputs/seeds.
- Separate competency, Bloom cognitive process, knowledge type, difficulty, exercise format, mode, confidence, correctness and assistance. Recall success is not conceptual mastery. Guided success is not unassisted evidence. Do not use response time as a mastery penalty.
- One mobile-first responsive webpage for iPhone, iPad and desktop browsers. Ordinary browser bookmarking, shared authenticated account and server-side session continuation. No native app, PWA installation, service worker, offline functionality, or separate mobile milestone.
- Keep student content and records private; verify source permissions, owner access, isolated development setup, backups and authorized local deployment. Do not expose a service publicly or change existing infrastructure without owner approval.

### 4.2 Critical path and estimates

The companion implementation plan contains task IDs and concrete checks. The roadmap intentionally preserves that order.

| Milestone | Proposed date | Focused effort | Priority / dependency |
|---|---|---:|---|
| M1 Foundation | Dec 26–28 | 2–3 h | P0 |
| M2 Lexical and morphology engine | Dec 29 | 3–5 h | P0; source curation and M1 services |
| M3 First working tutor | Dec 30 | 3–4 h | P0; M1–M2 |
| M4 Paradigms and understanding | Dec 31 | 3–5 h | P1; M2–M3 |
| M5 Curriculum and learning modes | Jan 1 | 3–4 h | P1; M3 and available M4 capabilities |
| M6 Dogfooding and release | Jan 2–3 | 2–4 h | P0 for any release; test existing supported scope |

Reserve January 2–3 for Parent testing, corrections, backup and restore checks, deployment and acceptance. Defer unfinished P1 features if they would consume this window.

**Total planning estimate:** 16–25 focused hours with Codex assistance, not a guarantee. M1–M3 alone are approximately 8–12 hours; add M6's mandatory verification/deployment safeguards before even a limited learner-facing release. Work in dependency order, not calendar order. Some independent data curation or pure unit tests can proceed while environment setup is blocked.

### M1 — Foundation (P0)

**Outcome:** a repeatable isolated development environment with a validated persistence model and separate learning records.

- [x] **M1.1** Inventory the existing application, tooling and supplied design artifacts.
- [x] **M1.2** Verify local Compose networking, health, development and test isolation, startup, credentials, TypeScript, ESLint and Vitest. The [Prisma 8.0.1 upgrade](decisions/003-prisma-8.md) passed isolated migration and application checks.
- [x] **M1.3** Implement the shared lexical and curriculum models. Review macrons, lookup normalization, alternate analyses, duplicate prevention and review status. Reconcile the lexical and curriculum drafts, then design Person, owned assessments, immutable items, accepted answers and responses.
- [x] **M1.4** Supply `pg_jsonschema` using the lab PostgreSQL image. Verify extension support, clean migrations, feature checks, uniqueness and foreign keys in isolated environments.
- [x] **M1.5** Provision test and learner identities with labeled fixtures. Verify server-side ownership, [Parent read-only review](decisions/001-review-and-ingestion.md), denied cross-person writes and test-history isolation.

**Design checkpoint.** [ADR 004](decisions/004-lexical-subtypes.md) covers the approved lexical core, shared principal-part roles and paradigms, Latin nouns, verbs, adjectives, possessives, pronouns, adverbs and sense-specific preposition government. The active schema implements these designs. Verify the school's fourth principal-part convention before importing verb answers.

**Deferred.** Keep [enclitic coordination](design/latin-conjunction.md), generalized case governance, lexical derivation links and [home lab reporting via FDW](decisions/002-home-lab-reporting.md) outside the immediate work. Track the development-only `tar` audit finding for release review.

**Exit gate:** clean startup, successful migration and seed, invalid feature bundles rejected, identical analysis duplicates rejected, authorized access succeeds and cross-person access fails. If PostgreSQL extension setup is blocked, continue only independent code/tests; do not claim the gate passed.

### M2 — Verified lexical data and morphology engine (P0)

**Outcome:** usable, authoritative starter data and reproducible linguistic operations.

- Review the shared page 147 vocabulary list printed on packet page 348 and verify citation conventions. Include familiar words for foundational forms. Preserve the list identity and original order; repeated school quizzes share the same list.
- Establish ingestion as a first-class task: validate structure/feature values; preserve stable IDs, source references and original spelling; identify duplicate or unresolved entries; support repeatable, idempotent imports with explicit rejected-row reports.
- Implement lexical lookup, approved glosses, principal parts/stems, form production and form analysis. Initially use verified materialized forms and bounded deterministic paradigms; distinguish unsupported requests from incorrect student responses.
- Independently curate a golden dataset: reviewed forms, principal parts, accepted alternative parses, incorrect answers, spelling/macron cases and unsupported/irregular cases. Record review and source; never derive the expected golden results solely from the generator under test.
- Add reproducible sampling and grading contracts for vocabulary and morphology. Preserve answer policies and generator/version provenance.

**Exit gate:** verified starter data, import counts and rejection evidence, deterministic tests pass, ambiguous forms handled correctly, unsupported cases fail closed. If school source pages are missing, continue labeled fixture testing, not school-aligned content claims.

### M3 — First working tutor (P0)

**Outcome:** a complete, independently useful feedback loop on the learner's actual devices.

- Mobile-first one-question-at-a-time browser practice; clear start/resume action and minimal navigation. Support typing/touch selection and explicit uncertainty.
- Implement reviewed vocabulary recall (both directions where appropriate), principal-part and word-form drills supported by M2. Correct, incorrect and unsure responses have clear, useful feedback.
- Basic Learn/Guided scaffolding where supported; prioritize Guided and Independent as the minimum release modes. Mode and assistance remain separate from correctness and confidence.
- Persist immutable served items, responses, timestamps and session summary; handle repeat submissions without duplicates. Resume after reload and server restart.
- Keep test-account and learner history separate. Validate access to another person's assessment is denied.
- Adapt phone, tablet and desktop layouts from the beginning: large touch targets, keyboard access, readable Latin with macrons, browser zoom, no hover-dependent controls and no clipped items. The same authenticated person can start on a phone and resume on an iPad or desktop.

- Verify [M3.6](latin-tutor-codex-implementation-plan.md) with reviewed test cases for both R1 directions and supported phrase exercises. Check diagnostic feedback and targeted follow-up without requiring learner participation.

**Exit gate — first usable vertical slice.** Verify that the tutor serves a short reviewed session, returns feedback and a summary, resumes saved practice and isolates individual records. Verify representative phone/tablet/desktop browser layouts and cross-device session continuity. Missing authentic source data means prototype only. Perform M6 release checks before Student uses it on the shared network.

### M4 — Paradigms and conceptual understanding (P1, preferred MVP)

**Outcome:** move beyond isolated recall into structured application and discrimination without uncontrolled sentence generation.

- Reusable paradigm UI with independent cell grading, accepted variants and feedback. Declension varies case/number (and controlled gender when relevant); conjugation fixes tense/voice/mood and varies person/number; synopsis fixes person/number/voice/mood and varies supported tenses.
- Start with verified earlier material and early-quarter pronouns, then supported regular verbs and bounded passive forms as data permits. Enable six-tense synopses only for verified verbs and voice.
- Run Experiment 01: five familiar human subject nouns × five suitable transitive verbs, attempting 25 contrast pairs (maximum 50 target sentences). Use deterministic grammatical realization plus seeded/constructive semantic selection; provide clear non-subject antecedents in context. Independently review each accepted pair; record failures, yields and data-model implications. Quarantine unsupported or unreviewed outputs. A smaller reviewed bank is acceptable for student use if the experiment is incomplete, but report the incomplete gate.
- Integrate at least one contextual distinction, initially reflexive versus non-reflexive pronouns. Work through example, diagnostic cue, near contrast and independent discrimination. Add possessive reference or case versus grammatical function only as verified content/time permit.
- Add a small number of curated parsing tasks or word and phrase translation drills; grade only validated objective components and alternatives. Do not claim general free-form translation scoring.
- Adapt tables and analysis layouts for phones (logical sections or labeled table scrolling), tablets and desktops without dropping required cells or feedback.

**Exit gate:** verified cell-level paradigm assessments; at least one taught, independently testable contrast; only reviewed sentences available to learner; report experiment yield and actual supported paradigms. Reuse curated examples if generator yield is weak.

### M5 — Curriculum alignment and instructional modes (P1, preferred MVP)

**Outcome:** practice driven by school's expectations and underlying learning objectives.

- Seed early third-quarter schedule, prioritize first ten instructional days and verified lists; keep day number distinct from assignment/quiz numbering. Represent homework prompts and quiz study specifications honestly; do not generate missing actual school exam questions.
- Map school activity sections to task types, reusable lists, competency and cognitive/knowledge-type metadata. Maintain the contrast catalog and case/function references. Report import completeness and unavailable source pages.
- Select practice by current instructional day, upcoming quiz scope or homework concepts. Distinguish quiz-readiness practice from concept practice. Default to taught content; optional preview must be explicit.
- Complete four modes within supported exercise types: Learn (examples/explanation), Guided (hints), Independent (no pre-response hints, feedback after response) and Exam (deferred feedback). Verify that mode changes assistance, not the Bloom level.
- Offer a selectable short mobile session (e.g. 3–5 minutes) and a fuller session (~20 minutes): recall, morphology, a paradigm, discrimination and supported contextual exercises. Keep learner pacing flexible and allow smaller quotas.
- Store underlying response evidence and uncertainty. Apply simple content selection initially; sophisticated adaptive mastery, spacing or 40/40/20 selection can follow in v1.1.

**Exit gate:** traceable early-quarter objectives, reusable shared lists, separate school-readiness and concept practice, four modes behave as specified for supported tasks, mixed practice session works. Report actual days/lists/activities imported and unsupported material.

### M6 — Dogfooding, deployment and release (P0)

**Outcome:** a stable, privately hosted tool with reviewed content, safe access and a clean learner record.

- Parent dogfoods as test user, identifies bad exercises or confusing interactions, and fixes/quarantines issues. Test Guided and Independent behavior, session resume, duplicate submit and feedback.
- Confirm direct cross-person access attempts fail, test-user aggregate exclusion and no effect on Student's history or selection. Verify Student's clean real learner account before use.
- Run and record unit, integration/migration, build/type/lint and end-to-end checks using actual repository scripts. Record any failures, unsupported content or unverified tests.
- Check accessibility and responsive views, including touch, keyboard, zoom, narrow-screen paradigms and cross-device continuation. Verify actual iPhone/iPad Safari when available; if physical devices were unavailable, disclose that compatibility remains unverified and request owner verification rather than claiming success.
- Prepare local Docker deployment configuration, persistent DB, health check, backup/restore and rollback instructions. Use existing private Debian lab and internal HTTPS/DNS only with explicit approval; no public access. Verify authenticated LAN access.
- Deliver parent/operator quick start, supported-coverage statement, release notes and outstanding backlog; leave existing environment intact until authorized.

**Release gate:** all P0 gates are verified, real reviewed practice works, identity isolation holds, local deployment and persistence have been checked and owner approves release. An unavailable deployment or unverified safeguard is a blocker, not completed work. If M4/M5 are incomplete, communicate a limited release and remaining scope.

### 4.3 MVP coverage and acceptance matrix

| Capability | Minimum verified release | Preferred MVP |
|---|---|---|
| Lexical data | One source-backed starter list, principal parts, reviewed forms | Additional early-quarter lists and reusable references |
| Morphology | Bounded form production/analysis, accepted alternatives | Paradigm UI, more verified forms/synopses |
| Conceptual practice | Case recognition, bidirectional word and phrase translation and targeted retry | Broader contrasts and independent transfer tasks |
| Curriculum | Quizzes 3-1 and 3-2 plus supported HW 3-2-1 phrases | First ten instructional days, source-backed homework/quiz specifications |
| Learning modes | Guided and Independent in narrow form | All four modes for supported exercises |
| Persistence | Person-specific history, uncertainty, grades and resume | Mixed sessions and further mode/competency evidence |
| Mobile web | Responsive phone/tablet/desktop browser flow and cross-device continuity | Adaptive table layouts and short-session options |
| Quality | Golden tests, verified source, safe migration, access isolation, documented deployment | Generator experiment results and wider content review |

No guaranteed grades or complete mastery thresholds are promised. Establish baseline learner evidence before choosing quantitative educational measures. Avoid a single score that hides unassessed versus weak skills.

### 4.4 If availability is limited

- 30–60 minutes: finish the smallest scoped test or verified import/task. Record checkpoint.
- 1–2 hours: finish a small capability with executable checks.
- Prioritize M1–M3 plus mandatory M6 checks over adding new exercise families. Defer M4/M5 breadth rather than release incoherent exercises, insecure access or unreliable grading.
- When a source is missing, ask for the actual page/packet and use clearly labeled fixtures only for tests. When a generator fails, fall back to curated approved examples. When infrastructure is unavailable, continue pure tests and report the blocked release gate.
- The owner decides whether a limited release is acceptable; security, data isolation, reviewed content and persistent evidence are not discretionary.

## 5. v1.1 — Curriculum breadth and evidence-based practice

**Proposed window:** January–February 2027, after early use and feedback.

- Extend reviewed third-quarter curriculum coverage: pronouns, idioms, passive voice, third/third-io/fourth conjugation, perfect passive system, relative pronouns, case/function, more paradigms and guided parsing.
- Expand concept contrast catalog and lexical sources incrementally; refine ingestion and regression set based on errors identified in use. Continue deterministic grading where reliable.
- Add competency reporting with separate readiness and conceptual evidence, unassessed versus weak, assistance, uncertainty and independent reassessment. Introduce prerequisite relationships and misconception classification where evidence supports them.
- Add simple adaptive scheduling and spaced repetition. Trial previously proposed sampling heuristic: 40% missed/uncertain, 40% new within taught scope, 20% previously successful; adjust based on observed benefit. Consider short browser-based review sessions, not a new app.
- Improve parent review and exercise quality reporting, still using the simple shared database and authorized person-scoped access.

**Gate to close v1.1:** expanded source-backed coverage, reviewed diagnostics, reproducible selection, and evidence that reporting distinguishes recall from understanding. Measure actual use and compare independent performance on comparable tasks; avoid inventing an effectiveness claim or fixed mastery threshold.

## 6. v2 — AI-assisted instruction and language generalization

**No committed date; gated by a reliable deterministic baseline.**

- Evaluate Latin-specific models and local small language models for explanation, analysis/feedback and constrained contextual generation. Use the curated golden dataset and separate task-specific benchmarks for grammatical validity, semantic coherence, feedback accuracy and cost. Assess actual model capabilities and runtime compatibility; no assumption that a particular model is sufficient.
- Trial AI-assistance where it adds educational value: contextual explanation, guided translation and bounded composition. Keep deterministic validation as a safeguard; human review and failure paths before publishing unverified outputs.
- Explore metacognitive coaching, Evaluate/Create tasks, deeper misconception remediation and more robust mastery estimates once enough independent evidence exists.
- Investigate an AI gateway/control plane (privacy filtering, cost/usage monitoring and reliability) only when model integration justifies it. No default transmission of learner records to external models.

**Exit principle:** measurable improvement over the deterministic baseline, transparent limitations, safe privacy/data handling and validated pedagogical feedback. AI is optional, not a requirement for continuing the product.

## 7. Beyond v2 — optional opportunities

- Generalize reusable pedagogical contracts to other languages, validating with a new language-specific morphology and curriculum adapter.
- Evaluate corpus ingestion, richer lexical/semantic models, attested examples and constrained sentence-generation scaling only if reviewed content and licensing justify the effort.
- Consider additional private-access or integrations only upon demonstrated need, with explicit owner authorization. Native apps, public hosting and classroom/tenant management remain deferred rather than implied commitments.

## 8. Repository and review cadence

Suggested organization: keep AGENTS.md at repository root; this roadmap at `docs/roadmap.md` (or root `roadmap.md` if preferred); charter and detailed implementation plan under `docs/`; design references under `docs/design/`. Preserve a short implementation status log and important decision records. Do not assume prior ChatGPT materials are directly available to Codex; supply the files explicitly.

After each milestone, record completed task IDs, commands/tests and results, content coverage, blockers and next task. Review actual progress and Student's feedback with Parent before promoting scope. Revisit later-stage roadmap items after the first release has accumulated useful evidence.

See the [project charter](latin-tutor-project-charter.md), [implementation plan](latin-tutor-codex-implementation-plan.md) and [verification log](implementation-status.md) for scope, task definitions and evidence.
