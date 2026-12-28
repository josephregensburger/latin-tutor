# Project Charter — Latin Tutor

**Version:** 0.2 (proposed; mobile-first web requirements clarified)  
**Date:** December 26, 2026  
**Project owner and sponsor:** Parent<br>
**Primary learner:** Student (Latin I)<br>
**Initial release target:** January 3, 2027, before the semester starts January 4, subject to verification<br>
**Delivery environment:** Private, self-hosted, mobile-friendly website on the home lab, accessible in ordinary browsers on phones, tablets and desktops  
**Companion:** `latin-tutor-codex-implementation-plan.md`

## 1. Executive summary

Build a reliable, curriculum-aware Latin tutor that helps a high-school Latin I student develop durable linguistic understanding while preparing effectively for classroom homework, quizzes and tests. The tutor must support more than memorization: it should help the student recognize patterns, distinguish similar concepts, produce and analyze grammatical forms, and transfer knowledge to unfamiliar examples.

The immediate deliverable is a useful application before the next school term, not a comprehensive Latin language platform. Start with independently valuable, deterministically graded practice, then expand the system as educational needs and verified evidence justify. Preserve the core pedagogical framework so that it can later support other languages.

**Guiding principle:** The school curriculum determines what the tutor should prioritize; underlying competencies determine what the learner should understand; observed performance provides evidence of progress.

## 2. Problem and opportunity

The school's third-quarter materials suggest a tension between homework that requires grammar application, parsing and distinctions among concepts, and quiz specifications that frequently emphasize recall of vocabulary and forms. These are different instructional demands, not evidence that either is unnecessary. Recall is foundational but should not be treated as sufficient evidence of conceptual mastery.

The existing workflow also requires considerable parent effort to choose suitable exercises, explain misconceptions, and track progress across sessions. A repeatable tutor can reduce that effort by combining curriculum alignment, reliable exercise generation, explicit feedback and persistent learner history.

The supplied quiz packet consists primarily of study specifications; it does not establish the precise questions that will appear on a future quiz or the learner's actual performance. Neither curriculum data nor student outcomes may be invented.

## 3. Objectives

| Objective | Intended outcome |
|---|---|
| Assessment readiness | Practice assigned vocabulary, principal parts, forms and paradigms in formats relevant to school assessments. |
| Conceptual understanding | Distinguish similar grammatical concepts, explain relevant cues and apply rules to new examples. |
| Reliable practice | Produce and grade linguistically valid, curriculum-appropriate exercises; preserve valid alternative answers. |
| Learning continuity | Retain each person's responses, uncertainty, assistance and history for future practice and review, including when switching devices. |
| Accessible mobile practice | Make it easy to start and continue short, meaningful practice sessions in the browser on Student's phone or iPad, without requiring installation. |
| Parent efficiency | Make relevant practice easy to select and provide a basis for reviewing errors and coverage. |
| Educational extensibility | Keep shared pedagogical logic separate from Latin-specific lexical, morphological and curriculum content. |
| Trustworthy ownership | Keep one shared database while separating each person's learning history; enable Parent to dogfood without affecting Student. |

The project is meant to supplement classroom instruction, not replace the teacher or guarantee a particular grade.

## 4. Educational design principles

### 4.1 Two distinct outcomes

- **Assessment readiness:** ability to perform the expected school tasks under suitable conditions.
- **Conceptual mastery:** ability to identify relationships, explain distinctions, apply rules and transfer knowledge independently.

Both are valuable. Neither should be reduced to a single score or inferred solely from vocabulary recall.

### 4.2 Independent design dimensions

Preserve independent metadata for the following, as applicable:

| Dimension | Meaning |
|---|---|
| Curriculum / competency | What is being taught or assessed. |
| Cognitive process | Revised Bloom taxonomy: Remember, Understand, Apply, Analyze, Evaluate, Create. |
| Knowledge type | Factual, conceptual, procedural or metacognitive. |
| Difficulty | Challenge level of a given exercise, independent of cognitive process. |
| Exercise format | What response or task the learner completes. |
| Learning mode | Assistance and feedback available during the exercise. |
| Mastery evidence | Learner-specific observed performance, confidence, assistance and context. |

Bloom's cognitive processes are not a rigid progression or a numerical difficulty scale. Focus the MVP on Remember, Understand, Apply and bounded Analyze tasks; later support Evaluate and Create when appropriate.

### 4.3 Learning modes

| Mode | Assistance and feedback |
|---|---|
| Learn | Instruction, worked examples and explanation. |
| Guided | Scaffolding and hints during practice. |
| Independent | Unassisted response followed by feedback. |
| Exam | Unassisted assessment with feedback deferred until the end. |

Record explicit uncertainty, correctness and assistance separately. Guided success is useful learning evidence but not equivalent to independent success. Distinguish unassessed from weak. Do not penalize slower reading or infer mastery from response time.

### 4.4 Instructional approach

- Begin with vocabulary and word-form fluency; connect morphology to grammatical function and meaning.
- Teach confusable concepts through worked examples, isolated contrasts, diagnostic cues, varied practice and later independent transfer. Example: reflexive versus non-reflexive pronoun reference with context that disambiguates the antecedent.
- Include paradigms (declension, conjugation, synopsis) with cell-level feedback.
- Prefer short, adjustable sessions (approximately 20 minutes when appropriate), with optional brief phone-friendly practice sessions (e.g. 3–5 minutes). Allow learner pacing, not mandatory time limits.
- Align ordinary practice to taught content and permit explicit preview. Separate school quiz-style recall and conceptual reinforcement, but reuse the same exercise and evidence engine.

## 5. Scope

### 5.1 Minimum worthwhile release (P0)

- Local, repeatable application startup; validated migration and appropriate persistence.
- Simple multi-person identity and server-side ownership checks.
- A verified starter vocabulary list and bounded initial morphology with source provenance.
- Vocabulary recall, principal parts and word-form production/analysis for supported content, with deterministic grading and accepted alternatives.
- Mobile-first responsive website with accessible practice flow, uncertainty, feedback, summaries and saved, person-specific response history. Phone, tablet and desktop browsers use the same account and backend.
- Independent and guided practice in minimal form.
- Reviewed bidirectional vocabulary and declension practice aligned with Quizzes 3-1 and 3-2 and HW 3-2-1. Use word and phrase prompts for case identification and translation. Grade only supported components. Explain specific errors and offer targeted follow-up practice.
- Verified correctness, test-account isolation and local release checks.

If source material is absent, fixture-only practice is a prototype, not a curriculum-aligned release.

### 5.2 Preferred initial MVP (P1 within this release window, if schedule allows)

- Reusable paradigm interface; bounded validated declension, conjugation and synopsis exercises.
- Expanded curated concept discrimination, especially early-quarter pronouns; launch only reviewed examples.
- Early third-quarter calendar, homework objectives and quiz specifications; reusable vocabulary and verb lists.
- All four learning modes within supported exercise types.
- Mixed short practice sessions with additional reviewed sentence patterns.
- Run and document the initial morphology generation experiment; derive requirements from observed failures instead of building a general-purpose generator first.

### 5.3 Explicitly out of scope for initial release

- R2 introduces [Lessons](design/lessons.md) as a first-class instructional entity. Each Lesson progresses from tutor-led instruction to student-led guided practice with rules or an LLM and then to unaided independent exercises.

- Exhaustive Latin grammar, full third-quarter content ingestion, corpus ingestion and semantic ontology expansion.
- Full-sentence translation in either direction is reserved for R2, including guided work on HW 3-3-2 and 3-4-3.
- Unrestricted stochastic sentence generation; unconstrained translation scoring.
- Runtime LLM dependency, local model benchmarking or AI gateway integration as required capabilities.
- Sophisticated mastery models, spaced repetition, adaptive algorithms or metacognitive coaching.
- Multi-tenant architecture, classroom administration, complex role hierarchies or multiple course enrollments.
- New infrastructure projects, cloud/public access and integrations unrelated to educational MVP.
- Native mobile apps, app-store distribution, Progressive Web App (PWA) installation/service workers, offline practice and push notifications. Ordinary browser access and bookmarking suffice; do not introduce separate mobile app or PWA work.

Later versions may address these after the first reliable vertical slice. Other languages are a design consideration, not an initial deliverable.

## 6. Technical architecture and design decisions

| Domain | Decision |
|---|---|
| Application | TypeScript; prefer existing framework if already selected. No new framework solely for novelty. |
| Persistence | PostgreSQL with Prisma; versioned, reviewed migrations. |
| Deployment | Docker on existing private lab infrastructure; no mandatory GPU, external AI service or public endpoint. |
| Lexical model | Lexeme, lexical sense, principal part, word form, semantic class and sense-specific verb frames. Keep morphological realization separate from pedagogy. |
| Curriculum | Course days, school activities, activity sections, reusable lists, source documents and competencies; distinguish school specification, original assigned prompt and actual assessment. |
| Assessment | Generated practice instance and item snapshot distinct from school activity; learner responses and evidence linked to the practice assessment. |
| Multi-person records | Single database, simple Person with a test-user designation and personId required on assessment/session. Responses inherit ownership. Shared morphology and curriculum; personal histories and derived state remain separate. |
| JSONB | Limit new JSONB fields to lexeme.inherent_features and word_form.features as controlled feature bundles. Use pg_jsonschema extension and version-controlled JSON Schema checks; preserve native PostgreSQL constraints in migration SQL. No generic metadata bags or new JSONB columns without explicit owner decision. |
| Generation | Deterministic rules, curated semantic constraints and reproducible seeded sampling. No unrestricted random substitution. Record version/seed or snapshot sufficient to reproduce and grade the served item. |
| UI | One mobile-first responsive website for phone, tablet and desktop browsers. Readable, scalable type and zoom; keyboard/touch support; clear uncertainty and feedback; adaptive paradigms; minimal distraction. No separate native app or PWA. |

### 6.1 Morphological correctness and source policy

- Distinguish lexical identity, surface form, features and sense. Multiple analyses of the same spelling can be valid. Preserve expected principal-part conventions, macrons, and explicitly documented normalization.
- Retrieve or realize only supported forms; return an explicit unsupported state rather than invent a form. Grade only within validated answer policies; accept valid alternatives and do not label ambiguity as student error.
- Semantic selection combines verified lexical senses, roles and verb frames. Unknown constraints do not imply permission to select arbitrary participants.
- For early reflexive/non-reflexive experiments, attempt the bounded five-subject/five-verb grid and record review decisions, rejection reasons and reproducibility. Only manually reviewed, unambiguous output is student-facing.
- Preserve curriculum source identifiers and references. Only use authorized material; do not fabricate school content or confuse study specifications with actual quiz questions. Use labeled synthetic fixtures for testing.
- A schema draft is an input to implementation, not an already validated production migration. Validate Prisma and PostgreSQL constraints in a disposable environment; report missing extension or tooling rather than quietly dropping constraints.

### 6.2 Privacy, security and operational boundaries

Student history stays private. Enforce person ownership server-side, disallow cross-person access unless explicitly authorized, exclude test accounts from aggregate education reporting, and never let Parent's responses modify Student's practice history or derived state. Separate dev/test data from real records. Minimize stored personal information, keep secrets out of Git, and back up persistent data.

No production database reset, migration, reverse-proxy/DNS change, external publication or disclosure of student data without explicit owner authorization. Use appropriate authenticated access before shared-LAN deployment; a profile switch alone is a development convenience, not authentication.

### 6.3 Mobile-first responsive web requirements (P0)

Design the phone-sized layout first and progressively adapt to larger tablet and desktop screens. Use a single responsive web frontend and the existing shared backend; Student should be able to bookmark the tutor in Safari on his iPhone or iPad. Do not require app installation, a PWA manifest, service workers, native app tooling or offline storage for practice.

- Minimize navigation: offer an obvious route to start or resume practice and avoid distractions unrelated to learning.
- Make controls touch-friendly, keyboard-accessible and comfortably spaced; do not rely on hover, precise tapping, color alone or screen orientation.
- Use scalable typography, readable Latin text with macrons, and layouts that remain functional at browser zoom and larger text settings. Avoid clipping or unintended horizontal page scrolling.
- Adapt paradigm and sentence-analysis layouts for narrow screens (e.g. logical sections, stacked rows or a clearly labeled table scrolling region when necessary); preserve all supported exercise functionality, grading and feedback across screen sizes.
- Retain person-scoped session state on the server so the learner can start on a phone and resume on an iPad or desktop after authenticating as the same person. Do not rely on device-local state as the source of truth.
- Codex may choose routine visual design, layout and component details within these constraints; obtain owner feedback at the milestone review. Prioritize a clear, usable learning interaction over visual ornament.
- Responsiveness and accessibility are acceptance criteria of every frontend task, not an independent milestone. Test representative phone, tablet and desktop viewport sizes and verify actual iPhone/iPad Safari operation before claiming device compatibility. If physical-device testing is unavailable, identify that limitation explicitly.

## 7. Deliverables and target milestones

The implementation plan provides task IDs, acceptance gates and time estimates. The charter defines purpose and decision boundaries; it is not a duplicate of that backlog.

| Target | Milestone | Evidence |
|---|---|---|
| Dec 26–28 | Foundation | Reproducible dev start, schema/SQL migration and person-isolation tests |
| Dec 29 | Lexical and morphology engine | Verified starter coverage; golden form and grading tests |
| Dec 30 | First working tutor | Real reviewed practice, feedback and persisted history |
| Dec 31 | Paradigms and understanding | Cell-level grading; at least one contextual contrast; initial experiment findings if reviewed |
| Jan 1 | Curriculum integration | Traceable early-quarter alignment and supported learning modes |
| Jan 2–3 | Dogfooding and release | Quality review, tests, backup/rollback, local deployment verification or explicit deployment blocker |

Working estimate: 16–25 focused hours with Codex assistance. Dates are flexible targets, not commitments. If time is limited, deliver the verified first vertical slice plus release safeguards rather than rush the broader scope. Resume the next incomplete task; never bypass a gate to meet a date.

## 8. Acceptance and success measures

Release acceptance depends on demonstrated software behavior, linguistic correctness, reliability, privacy and curriculum alignment. Evaluate proficiency, mastery and school performance over time. No learner score, improvement or demonstration of mastery is required for release.

Initial release is accepted by the project owner when all minimum-release gates are met and remaining limitations are documented.

| Criterion | Verification |
|---|---|
| Useful learning session | Using a test account, verify that the tutor presents a short session, grades supported responses, explains errors and restores saved history. |
| Valid content | Every student-facing starter item and answer policy is source-backed or manually reviewed; unsupported items fail closed. |
| Reliable grading | Golden fixtures cover correct/incorrect forms, acceptable variants, ambiguity and uncertainty; implemented rules pass tests. |
| Identity isolation | Parent can practice without changing Student's records or exercise-selection state; cross-person requests are rejected. |
| Evidence integrity | Correctness, confidence, assistance, mode and provenance remain distinct; responses survive restart; no generated practice is represented as actual school assessment. |
| Operational readiness | Development migration, build/tests, release config, local access controls, persistence, backup/restore and rollback instructions are demonstrated or documented as release blockers. |
| Usability | Phone, tablet and desktop layouts remain readable at zoomed/larger text sizes; touch and keyboard input, feedback and uncertainty work without relying on hover, color or speed. Paradigm layouts adapt without losing functionality. |
| Cross-device continuity | Start a practice session in a phone-sized browser and resume with the same authenticated person on a tablet-sized browser; prior responses, progress and pending items persist. Verify real iPhone/iPad Safari when available; disclose untested device coverage. |

**Educational success over time:** track separate changes in school-aligned recall, independent concept discrimination and transfer to novel reviewed examples. Compare like-for-like competencies and modes, sample size and uncertainty. School outcomes can be recorded if supplied but no target grade, mastery threshold, effectiveness claim or adaptive algorithm is committed in this charter. Establish a baseline before setting quantitative educational targets.

## 9. Roles, authority and change control

| Participant | Responsibility |
|---|---|
| Parent — sponsor, architect, reviewer | Owns scope and final decisions; supplies authoritative course materials; dogfoods; approves linguistic quality and releases; authorizes infrastructure changes. |
| Student — primary learner | Uses appropriate practice and provides feedback on clarity and helpfulness; does not need to test unfinished features. |
| Codex — implementation collaborator | Inspects code, implements scoped tasks, runs verification, documents decisions, blocks on missing evidence and presents reproducible results; does not independently change project purpose or acceptance criteria. |
| Classroom teacher/materials — curriculum reference | Establish expected instructional scope, assignment formats and terminology; no assumption of teacher involvement in development. |

Codex may make routine reversible implementation choices within the charter; report significant assumptions. Ask Parent before changing architecture, adding dependencies with substantial operational cost, increasing JSONB use, changing grading policy or data ownership, implementing major scope additions, taking any destructive operation, or deploying to shared infrastructure. Record important decisions and tradeoffs. Resolve discrepancies between the charter, earlier drafts and current code with Parent; never silently override the latest explicit decision.

## 10. Key risks and mitigations

| Risk | Mitigation |
|---|---|
| Scope creep before school resumes | Milestone gates, vertical slice first, deferred research/infra; stop when a smaller usable release is verified. |
| Invalid or incoherent generated Latin | Bounded rules and frames, seed, tests and manual review; quarantine any questionable outputs. |
| Quiz recall mistaken for mastery | Independent competency/cognitive dimensions; separate practice readiness and concept evidence. |
| Incomplete or ambiguous school sources | Preserve coverage/provenance, ask for pages, keep labeled fixtures separate, do not infer unknowns. |
| Learner record contamination | Required personId, server-side ownership and negative tests; separate test account. |
| DB extension/migration complexity | Isolated DB and pinned tooling; native SQL preserved; explicit blocker if pg_jsonschema unavailable. |
| Uncertain available development time | Flexible milestones and a minimum release; retain checkpoint notes. |
| Accessibility or practice fatigue | Mobile-first adaptive layouts, zoomable high-contrast text, large touch controls and short adjustable sessions; avoid unnecessary timers and dense charts. |

## 11. Companion documents and Codex handoff

Place this charter at `docs/project-charter.md` (suggested) and the existing implementation plan at `docs/implementation-plan.md`. Keep original design references in `docs/design/`. The plan lists the supporting artifacts, including the schema drafts, constraints SQL, TypeScript interfaces, curriculum analyses, competency/contrast catalog, experiment procedure, and version plan. Supply actual authorized course material separately; the artifacts may only summarize it.

Suggested instruction to Codex:

> Read the project charter and implementation plan before modifying code. Inspect the repository and its instructions; reconcile existing work with the charter and report gaps. Begin only the next incomplete milestone. Preserve the architecture, educational distinctions, scope boundaries and privacy safeguards. Test the deliverables, document limitations and progress, and stop at the acceptance gate for Parent's review. Ask before changing a committed design decision or expanding scope.

**Approval status:** proposed charter; implementation and deployment are not asserted complete. Owner may approve or revise this charter before work begins.
