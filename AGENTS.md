# AGENTS.md — Latin Tutor

## 1. Mission and scope

Build a reliable, private Latin I tutor for Student that supports both school-assessment readiness and genuine conceptual understanding. Deliver a small, usable educational application before pursuing advanced infrastructure, unrestricted generation, or AI integration.

Parent is the project owner and acceptance reviewer. Follow his latest explicit decisions. This file governs repository work; the charter defines the project goals, and the implementation plan defines the work sequence.

## 2. Before starting work

- Read the project charter, implementation plan, and latest implementation status. Suggested locations: `docs/project-charter.md`, `docs/implementation-plan.md`, `docs/implementation-status.md`. Look for their original filenames if they have not been renamed.
- Inspect existing repository structure, local instructions, Git status, package scripts, lockfiles, schema, migrations, tests, and relevant design artifacts before editing.
- Identify the current milestone and smallest unfinished testable task. Reuse existing code and tooling; do not scaffold a competing architecture.
- Report missing inputs, conflicts with the charter, and significant assumptions. Do not infer that a proposed plan has been implemented.
- Do not assume access to prior ChatGPT conversations, private saved files, or school materials. Ask for the needed artifact or use explicitly labeled test fixtures.
- Follow repository-specific nested instructions where applicable. If project documents conflict materially, ask Parent rather than silently changing a committed design.

## 3. Engineering conventions

- Use TypeScript, PostgreSQL, Prisma, and Docker. Follow the established frontend/backend frameworks, package manager, formatting, linting, test runner, and version conventions. Do not add dependencies without a concrete need.
- Prefer strict TypeScript, explicit domain contracts, small composable functions, and clear, descriptive names. Avoid `any` and unsafe casts unless justified and isolated.
- Keep Latin-specific lexical/morphological logic separate from language-agnostic exercise generation, assessment, grading and persistence. UI components must not duplicate linguistic or grading rules.
- Keep domain logic deterministic and independently testable. Inject random seeds, clocks or external dependencies where needed. Document non-obvious rules and assumptions.
- Reuse current abstractions; introduce new abstractions when a demonstrated need exists. Avoid speculative frameworks, excessive service layers and premature optimization.
- Validate inputs at system boundaries. Handle unsupported or ambiguous cases explicitly. Never fabricate valid-looking data to suppress an error.
- Keep commits small and reversible. Do not overwrite unrelated user changes, rewrite Git history, or create commits unless requested or authorized by the current workflow.

### Readability and formatting

- Apply the repository Prettier configuration to new and edited TypeScript and TSX across the project. Use an 88-column target, two-space indentation, double quotes, semicolons and trailing commas. Expand complex objects and test fixtures across lines so related fields are easy to scan.
- Prefer descriptive names over single-letter abbreviations. Extract named functions for complex validation rules and use intermediate variables to clarify nested expressions.
- Separate logical steps with blank lines. Explain the intent behind non-obvious domain decisions in comments.
- Give each test a descriptive name. Include the behavior or failure condition in each parameterized case so failures make sense without looking up a row number.
- Run `npm run lint` for ESLint and formatting checks. Automated Prettier checks and `npm run format` currently cover `lib/contracts`. Elsewhere, use the installed Prettier on the edited files or ranges. Keep unrelated formatting changes out of functional edits.

## 4. Data architecture — committed constraints

- Use one PostgreSQL database. Shared lexicon, morphology, curriculum, competency definitions and exercise templates are not duplicated per user.
- Use a simple `Person` entity with a test-user designation. Each practice assessment/session requires a `personId`; responses inherit ownership through their parent assessment. Learner history, derived estimates and adaptive selection remain person-scoped. Exclude test accounts from aggregate educational reporting. Parent's dogfooding must never modify Student's history or selection state.
- No multi-tenant architecture, classroom-management hierarchy or separate learner profiles/enrollments for the MVP. Enforce ownership on the server, not just in UI filters. Authenticate users appropriately before shared-LAN release.
- Preserve existing JSON fields `SentenceToken.morphology`, `AnalysisRun.output` and `StudentAttempt.stageAnswers` for their original uses.
- Prefer relational columns, keys, foreign keys and constraints. For new fields, JSONB is approved only for `lexeme.inherent_features` and `word_form.features`. No additional JSONB metadata bags without explicit approval.
- Follow [ADR 004](docs/decisions/004-lexical-subtypes.md) for Latin lexical subtypes. Store `irregular` only on applicable subtypes. Allow unforeseen inherent properties without duplicating relational fields.
- Keep versioned `pg_jsonschema` CHECK constraints on the two approved feature bundles. Preserve native SQL constraints alongside Prisma migrations, including deliberate uniqueness and referential rules. Verify extension support in dev, shadow and deployment environments; report blockers rather than dropping constraints.
- Validate migrations with the pinned Prisma CLI and an isolated PostgreSQL database. Preserve existing data and use migrations, not ad hoc schema resets in shared environments.
- Distinguish school activity specifications, supplied school prompts, generated exercise instances and learner response evidence. Reuse curriculum lists; preserve source identifiers. Unknown dates, counts, answers and scores remain unknown.
- Store enough immutable item/answer information and generator/version/seed provenance to grade and reproduce the exercise actually served, even after templates change.

## 5. Latin and pedagogical correctness

- Separate lexical identity, sense, principal parts, surface forms and grammatical features. Do not assume spelling uniquely identifies a parse. Preserve source orthography/macrons and document normalization independently.
- Use the school's verified principal-part conventions, approved glosses and curriculum coverage. Never invent source vocabulary, quiz questions, homework prompts or answer keys. Synthetic fixtures must be clearly labeled and excluded from school-aligned production content.
- Use deterministic generation/realization and bounded seeded sampling. Enforce morphological, semantic, syntactic and discourse constraints; reject unsupported, implausible or ambiguous exercises unless ambiguity is intentionally supported by the answer policy.
- For sentence-generation experiments, retain the inputs, seed, accepted/rejected items and rejection reasons. Only reviewed outputs may be published to the student-facing content pool. Grammar rules and generator output are not their own independent validation oracle.
- Keep educational dimensions independent: competency/curriculum, Bloom cognitive process, knowledge type, difficulty, exercise format, learning mode and learner evidence. Do not equate recall with understanding, or Bloom level with difficulty.
- Preserve school-quiz readiness and conceptual practice as distinct views of the same content and evidence engine. Teach contrasts using explicit cues, examples and independent transfer; do not use mere repeated recall as proof of discrimination.
- Respect Learn (worked examples), Guided (hints/scaffolding), Independent (unassisted with feedback) and Exam (unassisted with deferred feedback). Record uncertainty, confidence, correctness, assistance and timestamps separately. Do not penalize slower reading or infer mastery from elapsed time. Keep unassessed distinct from weak.
- Grade only supported outcomes; accept verified valid variants and analyses. Do not claim reliable grading of arbitrary free-form translations. If a prompt/grading rule is questionable, quarantine it and report it.

## 6. Testing and definition of done

- Build an independently reviewed golden dataset alongside the first lexical import and morphology implementation. Include expected forms, accepted alternate analyses/answers, incorrect answers, irregular or unsupported cases, macrons and explicit ambiguity. Record source and review status. Do not generate the golden expected outputs from the code under test.
- Make import validation an early implementation task: source provenance, duplicate detection, stable IDs, missing-field handling, idempotent re-import, valid feature bundles and visible rejected-row reports. Never silently discard invalid rows.
- Unit-test deterministic linguistic and grading rules, template constraints, normalization, unsupported behavior and reproducibility.
- Integration-test schema/migrations (including negative JSON Schema and uniqueness/FK cases), imports, persistence and owner-scoped read/write access. Attempt cross-person requests and confirm test activity cannot affect the real learner.
- End-to-end test a short practice session: select covered content, answer or mark unsure, receive appropriate feedback, persist/resume after restart, and keep the other user's history clean. Verify applicable mode behavior and duplicate-submit handling.
- Check keyboard/touch navigation, readable text, browser zoom, responsive paradigm tables and feedback that does not rely solely on color.
- Use actual repository scripts for formatting, linting, type checking, tests and build. Discover them from package scripts/docs; do not assume a specific command or test runner is installed. State what ran, what passed/failed, and what could not be verified.
- Do not mark a task complete based on code inspection alone when executable tests or linguistic review are required. Preserve a working prior milestone; label fixtures/prototypes/partial coverage honestly.

## 7. Privacy, operational safety and scope control

- Do not commit credentials, tokens, unneeded personal details, actual student responses, proprietary source files or local database dumps. Use environment configuration and existing secrets practices; examples contain placeholders only. Keep logs and fixtures free of learner-identifying details whenever possible.
- Work in isolated dev/test environments; verify database targets before running migrations or seeds. No destructive SQL, database resets, production migrations, DNS/reverse-proxy changes, shared-host deployment or external publishing without explicit authorization. Prepare documented backup/rollback before release.
- Do not add external AI or analytics calls that transmit student content or learner records by default. Runtime LLMs, AI gateway, pgvector, corpus ingestion, elaborate adaptive models and unrestricted generation are deferred unless specifically requested.
- Avoid time-consuming infrastructure work if simpler implementation delivers educational value. Prioritize verified end-to-end vocabulary/morphology practice first; extend with paradigms, contextual contrasts, curriculum alignment and other modes in planned order.
- Ask Parent before material changes to architecture, data ownership, grading policy, approved JSONB usage, educational scope, infrastructure, significant dependencies, or release criteria. Routine reversible choices may be made using existing conventions and documented.

## 8. Handoff at each milestone

Keep `docs/implementation-status.md` current, including:

1. Completed task IDs and evidence.
2. Files changed and key design choices.
3. Commands/checks run and actual outcomes.
4. Content coverage, missing sources, known defects and unverified assumptions.
5. Decisions required from Parent, if any.
6. Next incomplete task ID and a recommended next action.

Record important architectural decisions in a short ADR under the existing documentation structure (suggested `docs/decisions/`). Document alternatives and rationale; do not duplicate the charter or rewrite the backlog to conceal unfinished work.

Stop at a verified milestone gate for review unless explicitly asked to proceed further. If availability changes, leave a runnable increment and checkpoint. The target is a useful, trustworthy tutor, not maximum feature count.

## Approved clarifications

Follow [the review and ingestion decision](docs/decisions/001-review-and-ingestion.md). Parent has read-only review access to Student progress, responses and remediation. Reject unauthorized cross-person access and all Parent writes to Student history. Accept any verified, contextually valid analysis in ordinary practice. Apply verified instructor keys for specific school quizzes and exams. Keep population tools in Git-ignored `ingestion/` and input data outside the project.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
