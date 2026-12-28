# Implementation status · 2026-12-26

## M1.1 complete · repository inventory

Parent approved the [v0.2 backlog](latin-tutor-codex-implementation-plan.md). M1 remains open. The [README](../README.md) documents startup commands, existing functionality and the three grandfathered JSON fields. AGENTS.md, README, charter, roadmap and backlog use Parent and Student. The environment example now matches the existing Compose edits. Keep 3030 and 55432 local and standardize production ports at release.

The project uses npm, TypeScript, Next.js 16, React 19, Prisma 8.0.1, PostgreSQL 17 and a Python LatinCy service. Preserve translation, vocabulary quizzes, admin review and health routes. Two migrations cover the original sentence and vocabulary models. Person and owned assessments are absent.

The local, Git-ignored Latin I Homework 2026–2027 PDF is authoritative. No school content was imported or reviewed. The external latin-tutor-codex-handoff.zip passed unzip -tq. Inventory confirms lexical and curriculum Prisma drafts, companion SQL, TypeScript contracts and curriculum analyses. Reconcile these during M1.3. Archived instructions have not replaced project guidance. No decision blocks M1.2.

## Verification

- Source text scan found no remaining personal identifiers from the requested list. Private PDF and generated outputs excluded.
- `docker compose config -q`, `node_modules/.bin/prisma validate` and `npm run db:generate` passed using the existing installation (Prisma 7.10.1).
- `node_modules/.bin/tsc --noEmit --incremental false` failed. Client generation cleared database-related errors. The initial check also identified a missing WorkflowSteps component, since restored.
- At inventory time there was no tracked npm lockfile or lint, format or test script. Build, extension support and ownership tests remain unverified.

## Local ingestion increment

- [Approved decisions](decisions/001-review-and-ingestion.md) recorded in AGENTS.md and linked from README. Parent review and assessment-specific grading remain pending application work.
- Git-ignored ingestion/import.ts and ingestion/check.mjs target existing vocabulary quizzes only. .gitignore, .dockerignore and tsconfig.json isolate the local tools from source control, image builds and app type checking. README documents usage. No reset or real data load performed.
- git check-ignore and standalone strict TypeScript check passed. Prisma migrate deploy applied both existing migrations to a disposable PostgreSQL 17 container. node ingestion/check.mjs passed dry run, synthetic protection, invalid and duplicate rows, insert, repeat, conflict and unchanged-after-conflict checks. Container removed. These checks do not cover future lexical tables or satisfy the M2 content gate.

## M1.2 complete · 2026-12-26

Compose configuration, lint, typecheck and nine unit tests passed at closeout. The optional integration test skipped without TEST_DATABASE_URL and previously passed on disposable PostgreSQL 17. Startup, health checks, database isolation, build and credential checks are documented below. Track the development-only tar audit finding before release.

## Session checkpoint · M1.3 in design review

Parent moved the MVP target to January 3, 2027. The semester begins January 4. Reserve January 2–3 for release verification and corrections. See the [revised schedule](roadmap.md).

M1.1 and M1.2 are complete. Start the next session with the Parent-requested home lab deployment check before resuming schema design.

### First next session · Home lab deployment sanity check

1. Review all staged, unstaged and untracked changes on `feat/q3dev`. Run checks, inspect the staged diff for secrets and private material, and commit all intended repository changes. Keep local environment files, school documents, ingestion tools and learner data out of Git.
2. Verify the GitHub destination and push the working branch to `origin`. Record the commit SHA.
3. Confirm the home lab host, checkout path and authorized access. Check for local changes, then clone the working branch or fast-forward its clean checkout. Verify the deployed SHA matches GitHub.
4. Follow the [README](../README.md) on an isolated home lab target with host-specific credentials. Check port and network conflicts, existing volumes and rollback options first. Preserve any existing database and back it up before changes. Build and start Compose. Keep the unauthenticated development web service restricted to the intended test client, for example through a loopback binding and SSH tunnel. Avoid shared release, DNS changes and real learner data.
5. Verify web reachability from the intended client, app and DB health, web-to-database and web-to-NLP DNS and connectivity, LatinCy model readiness, PostgreSQL loopback binding, unpublished NLP port and separate backend networks. Restart and repeat checks, confirming persistence. Record results and any manual workarounds. On failure stop only the test stack and preserve volumes for diagnosis.

### After the deployment check

Resume with **WordForm** in the lexical draft and companion SQL from the external handoff ZIP. Review how to preserve macrons, normalize searches, allow multiple analyses per spelling, reject duplicate analyses and gate generation on reviewed forms. No decision blocks this review.

[ADR 004](decisions/004-lexical-subtypes.md) records the approved lexical core, Latin noun, verb, adjective, possessive, pronoun, adverb and preposition designs, including sense-specific preposition government. Keep [conjunctions and enclitics](design/latin-conjunction.md), LexemeRelation and generalized case governance deferred.

The Prisma 8 baseline still has eight application models. No M1.3 tables or migrations have been applied. Reconcile the lexical and curriculum drafts before adding person-scoped practice models. Verify the school's fourth principal-part convention before importing verb answers. The PostgreSQL image needs pg_jsonschema for M1.4. The M1 gate remains open.

Work is local on `feat/q3dev` with staged, unstaged and untracked files. Include the new ADRs, design note, migrations, lockfile and tests in a future reviewed commit. Keep credentials, school materials and ingestion tooling private.

### M1.2 · Compose configuration

Parameterized published ports, database and schema names and NLP model in Compose and the local environment. Host Prisma CLI, app and DB health route share lib/database/connection.ts. Explicit DATABASE_URL takes precedence. README covers existing volumes. Default and custom Compose rendering assertions, Prisma validation and git diff --check passed. No services restarted or database changes made. After restoration of components/WorkflowSteps.tsx on feat/q3dev, `node_modules/.bin/tsc --noEmit --incremental false` passed. Production build verification remains pending. See the isolated startup verification below.

Initial Compose configuration assigned web, database and latin-nlp to the shared `latin-tutor` bridge. Verified network names, driver and service membership with `docker compose config --format json`.

Verified from the running web container that database:5432 resolves to 172.23.0.2. Removed the database host and NLP URL overrides from local environment files. Compose supplies internal service addresses. Host Prisma retains its localhost fallback.

[Home lab reporting](decisions/002-home-lab-reporting.md) is an accepted future design. Retain the configurable development database port. FDW setup and reporting views are deferred.

### M1.2 · Service connectivity verified

Parent confirmed DNS resolution, PostgreSQL TCP access and Latin NLP health from the web container. Both `/api/health` and `/api/dbhealth` passed at `127.0.0.1:3000`. The database endpoint connected and ran `SELECT 1`. Use IPv4 loopback for these checks because `localhost` failed in this container. The cause remains unverified.

### M1.2 · Local databases provisioned

Added `npm run db:setup` in package.json, scripts/setup-databases.sh and README instructions. Verified the existing Compose database latin_tutor and created latin_tutor_test with restricted owner latin_test. Removed PUBLIC CONNECT on both. The development superuser still has cluster-wide access. Generated the password in ignored .env.test.local.

Shell syntax, Git ignore check and two consecutive setup runs passed. The test login authenticated over TCP to test and received a permission denial from development. No migrations, schema changes, resets or seeds were run in this step. Automated test configuration and application schema work remain pending.

### M1.2 · Lint and unit test tooling

Added Vitest 4, ESLint 10, package scripts and package-lock.json. Dockerfile uses npm ci. eslint.config.mjs applies recommended JavaScript and TypeScript rules and Next.js Core Web Vitals directly to avoid the React preset's ESLint 9 dependency. README lists commands.

`npm run lint`, `npm run typecheck` and `npm test` passed. All five tests in lib/vocabulary/fields.test.ts cover existing macron, whitespace, punctuation and gender normalization. These are unit tests only. Database test wiring and production build verification remain pending.

### M1.2 · README startup walkthrough

Verified the current working tree in a separate Compose project with alternate loopback ports, network and temporary in-memory PostgreSQL storage. Docker build (cached NLP layers), startup, both student and prototype HTTP 200 checks, db:setup isolation, Prisma generation and shutdown passed. Compose --wait returned before Next.js listened. The README retry loop passed on startup and restart for app, database and NLP health, including model_status ready. Removed temporary Compose resources.

Prisma status correctly reported two pending migrations on the empty database. No migrations or seeds applied. Vocabulary page, database persistence across restart and production build were outside this check. npm reported four high-severity findings during Docker build. Review before release.

### M1.2a · Prisma 8.0.1 upgrade

[ADR 003](decisions/003-prisma-8.md) covers the schema reader, native baseline and existing database path. Updated package scripts, lockfile, Prisma config, client, four vocabulary queries, Vitest configuration, integration test, lint exclusions, Docker and README. Compose uses a fresh dependency volume and emits the contract after mounting source. PostgreSQL volume is unchanged.

Verified clean npm ci, db:generate, typecheck, lint, Docker build, Compose config, isolated Next.js production build and HTTP vocabulary list. Disposable PostgreSQL 17 passed Prisma 7 deploy followed by Prisma 8 db sign and db verify, plus empty database migration and verification. Repeated db:migrate reported up to date. Six tests passed on host and Alpine with a dedicated test login, including synthetic nested creation, query and grading. No existing local database was signed, reset or migrated. Parent confirmed the local Compose build and service connectivity after the upgrade. Prisma 8 schema verification on the persistent databases remains pending.

The four previous findings cleared. npm audit --omit=dev returned zero. Full audit reports one high finding in tar 7.5.24 via the Prisma CLI. Compatible npm audit fix in the temporary copy did not clear it. Recheck for an upstream update. Non-public schema settings now fail explicitly.

### M1.2 · Backend network isolation

Updated Compose, local environment, .env.example and README. Applied with `docker compose up -d --no-build --wait`. Compose reported web on 3030, PostgreSQL on 127.0.0.1:55432 and no NLP host mapping. Verified custom database address and port rendering. Docker network inspection confirmed web and database share latin-tutor, while only web and NLP share the internal latin-tutor_nlp bridge. All three HTTP health checks passed from web with model ready. PostgreSQL could not resolve latin-nlp. No migration or reset performed.

### M1.2 · Development credentials

Replaced hard-coded development credentials in Compose and connection.ts with required variables. .env.example has an empty password. Updated README, database setup role handling, ignored development importer and Prisma config for credential-free image generation. Production file-mounted secrets remain deferred to deployment. The development role remains a superuser.

Verified the existing owner, rotated the password via psql on the existing volume and checked TCP authentication, host SELECT 1, web /api/dbhealth and test-login isolation with npm run db:setup. No reset or migrations. Docker web build and Compose validation passed. Blank example credentials correctly fail validation. Lint, typecheck and nine unit tests passed. The optional quiz integration test skipped without TEST_DATABASE_URL.

### M1.3 · Lexical design decision

[ADR 004](decisions/004-lexical-subtypes.md) records subtype-specific irregularity and the revised feature validation policy. Updated AGENTS.md and the implementation plan. Next reconcile the subtype definitions and integrity constraints with the Prisma 8 baseline. No schema or migration applied. The current PostgreSQL image lacks pg_jsonschema, an open M1.4 dependency.

LatinNoun design updated in ADR 004. Declension remains optional. Added declension subtype, paradigm key and mutually exclusive number restrictions. Storage and migration work remain pending.

Parent approved LatinVerb and shared lexical support tables in [ADR 004](decisions/004-lexical-subtypes.md). The design uses the recommended three-way person behavior enum. Verify the school's fourth principal-part role before importing or grading it. M1.3 implementation remains open.

Saved [LatinConjunction and enclitic coordination](design/latin-conjunction.md) for later review, including the worked query, realization and parsing examples, and open modeling questions. No schema changes.

Parent approved LatinAdjective in [ADR 004](decisions/004-lexical-subtypes.md), including separate comparison availability, comparison irregularity and declensional irregularity. Schema implementation remains pending.

Parent approved LatinPronoun and Option B in [ADR 004](decisions/004-lexical-subtypes.md). LatinPossessive extends LatinAdjective and records possessor person, number and reflexivity. Next reconcile the approved subtype relationships with the shared lexical draft for M1.3. No schema changes or migrations applied.

Parent approved the four-field LatinAdverb design in [ADR 004](decisions/004-lexical-subtypes.md). LexemeRelation remains open for review. Schema implementation is pending.

Parent approved LatinPreposition and LatinPrepositionGovernment for the MVP in [ADR 004](decisions/004-lexical-subtypes.md). Generalized case governance is deferred. M1.3 schema implementation remains pending.

### Acceptance criteria update

Release checks assess the tutor through scripted test accounts and reviewed answer keys. Learner outcomes are tracked separately over time. M3.6 specifies early homework coverage, guided translation, diagnostic feedback and targeted follow-up. These checks are pending implementation. The home lab rehearsal remains first next session, followed by WordForm.

### M1.3 · Standalone lexical schema checkpoint

[Lexical draft](../prisma/drafts/lexical.prisma) formalizes ADR 004. WordForm and LexicalSense are provisional relationship targets pending review. Subtype language and part-of-speech columns support composite foreign keys. Future SQL checks must fix their values, enforce the annotated grammar rules, validate JSONB and reject duplicate analyses. Prisma 8.0.1 rejected the handoff's JsonbPathOps syntax, so the draft preserves the GIN index as a native SQL requirement for M1.4.

From the repository root, `npx prisma contract emit --config prisma/drafts/prisma.config.ts` writes only to ignored generated/lexical-draft. Emission, counts (14 tables and 13 enums), scoped foreign key checks, typecheck and lint passed. No migration, database validation or active schema changes. Resume with the deployment rehearsal, then review WordForm.

## Dec 27 • M1.3 lexical checkpoint

The active Prisma schema and lexical_core migration now include the approved Latin subtypes and shared lexical tables. Sense and form details remain provisional. The lab override provides pg_jsonschema on a fresh PG17 volume. The base Alpine cluster is unchanged. README covers startup and rollback.

Local checks passed for lint, typecheck, nine unit tests, production build, fresh migration, Prisma verification, DB and NLP health and scripts/check-lexical.sql (synthetic ambiguity, JSON, uniqueness and FK checks). Subsequent restricted-login runs passed all 10 Vitest tests locally and in the isolated lab. Lab commit e1e1125 passed dev and test migrations, synthetic SQL checks and test login isolation. Before and after Compose restart, both health routes and student vocabulary returned HTTP 200, LatinCy reported ready and Prisma verified the contract. Only web joins both networks. Web and PostgreSQL bind to loopback. No shared LAN release or shadow database verification. No content imported. Next M1.3 work includes owner-scoped assessment and curriculum review.

## Dec 27 · M1.3 WordForm review

Compared the handoff Prisma and companion SQL with the active lexical migration. [WordForm review](design/word-form.md) records current guarantees and proposed approval and provenance rules. Added lib/latin/word-form.ts and synthetic tests. Extracted the existing spelling transform from lib/vocabulary/fields.ts without changing gender or answer behavior.

npm test passed 16 tests and skipped the optional database test. npm run typecheck, npm run lint and git diff --check passed. No build, migration, database check, school import or linguistic review in this increment. Search-key creation is available to future imports. Review gating is proposed only.

Next M1.3 step is Parent review of the three statuses and provenance representation before database enforcement. LexicalSense, curriculum and owned assessments remain open.

## Dec 27 · M1.3 WordForm review states approved

Parent approved PENDING (default), APPROVED and REJECTED. Updated both Prisma schemas, generated the word_form_review migration, snapshot and db ref, and extended scripts/check-lexical.sql. See [WordForm](design/word-form.md) for conversion and rollout notes.

Prisma 8.0.1 contract emission, planning, migration and db verify passed on disposable PG17 with pg_jsonschema. Verified three lowercase synthetic rows converted correctly, default and valid states worked and an invalid state failed. Lexical SQL checks passed. Container removed. No persistent databases touched. Lint, typecheck and 16 unit tests passed. Optional quiz integration skipped. Build and shadow database unverified.

Next M1.3 decision is origin and sourceReference. Generation filtering and review invalidation remain unimplemented.

## Dec 27 · M1.3 WordForm provenance approved

Updated both Prisma schemas, word_form_provenance migration, snapshot, db ref, scripts/check-lexical.sql and [WordForm design](design/word-form.md). Required IMPORTED, GENERATED or MANUAL and nonblank sourceReference. Legacy conversion assumes explicit KIND:reference. Inspect and reconcile existing values before rollout.

Prisma 8.0.1 generation, planning, migration and verification passed on disposable PG17. Missing provenance stopped migration without changing the row. Retrying with a synthetic reference preserved embedded colons and APPROVED status. SQL checks passed including invalid origin, null and blank references. Container removed. No persistent migrations or content imports. Build and shadow database unverified.

Next M1.3 review is LexicalSense. Source verification, review invalidation and generation filtering remain application work.

## Dec 27 · M1.3 LexicalSense review

Compared the handoff with the active schema in [LexicalSense](design/lexical-sense.md). Extended scripts/check-lexical.sql with synthetic equal glosses, distinct government, cross-lexeme rejection and duplicate case rejection.

Fresh migration exposed a skipped WordForm blank-reference check on empty tables. Corrected the uncommitted word_form_provenance migration postcheck to require the validated constraint and regenerated its package. Replayed all four migrations on fresh disposable PG17. Prisma db verify and the full lexical SQL script passed. Containers removed. No persistent data changed. No linguistic validation or UI work.

Next M1.3 decision is whether to require nonblank gloss and sourceReference and independent review for senses. No sense schema changes yet. Semantic classes and verb frames remain pending.

## Dec 27 · M1.3 LexicalSense storage approved

Updated both Prisma schemas, lexical_sense_review migration, snapshot, db ref, scripts/check-lexical.sql and [sense design](design/lexical-sense.md). Gloss and sourceReference must be nonblank. Definition remains optional. Independent review defaults to PENDING.

Prisma 8.0.1 generation and planning passed. Disposable PG17 upgrade blocked a synthetic missing reference, then preserved the corrected row and defaulted its status. Prisma db verify passed. Fresh and upgraded databases passed lexical SQL checks including blank text, missing provenance and invalid status. Container removed. Lint, typecheck and 16 unit tests passed. Optional quiz integration skipped. No persistent database changes, content review, build or shadow check.

Next M1.3 review covers SemanticClass and SenseSemanticClass. Source verification and exercise eligibility remain application work.

## Dec 27 · M1.3 SemanticClass review

[Proposal](design/semantic-class.md) reconciles the handoff's single-parent hierarchy and many-to-many direct sense memberships. Added standalone snapshot validation and eight synthetic cases in lib/lexicon/semantic-class{,.test}.ts. Typecheck initially rejected bigint literals. Switched fixture construction to BigInt(). Typecheck, lint, git diff --check and 24 unit tests passed. Optional database test skipped. No schema edits, migration, build or school classifications in this step.

Next M1.3 decision is Parent approval of the two tables and ancestor matching. Database integrity, concurrent cycle prevention and role matching remain unimplemented.

## Dec 27 · M1.3 semantic classes approved

Updated both Prisma schemas, semantic_classes migration, snapshot, db ref, scripts/check-lexical.sql, lib/lexicon/semantic-class.ts and tests. [Design](design/semantic-class.md) covers direct memberships, upward matching and cycle prevention.

Both Prisma contract emissions, migration planning, fresh PG17 migration, db verify and lexical SQL checks passed. A separate two-client test observed a conflicting reparent blocked until commit and then rejected with 23514. Container removed. Lint, typecheck and 27 unit tests passed. Optional quiz integration skipped. Build and shadow checks not run. No persistent database changes or school classifications.

Next M1.3 review covers VerbFrame, FrameRole and FrameRoleClass. The matcher is standalone pending role and generation integration.

## Dec 27 · M1.3 verb frame review

[Verb frame proposal](design/verb-frame.md) compares the handoff with ADR 004. Added lib/lexicon/verb-frame.ts and synthetic tests for participant checks using the semantic matcher. Assumes one participant per role and externally resolved reference. No schema edits, database checks, build, linguistic review or generation in this step.

npm test passed 31 tests with optional quiz integration skipped. Typecheck and lint passed. Next M1.3 decision is approval of the three shared tables, construction uniqueness per sense and separate Latin realization rules. Verb-only integrity and mapping rules remain pending.

## Dec 27 · M1.3 verb frame storage approved

Added VerbFrame, FrameRole and FrameRoleClass to both schemas, verb_frames migration, snapshot and db ref. [Design](design/verb-frame.md) records composite scope keys and separate Latin realization. Extended scripts/check-lexical.sql with synthetic defaults, reuse across senses, duplicate, blank, nonverb, language, ownership and deletion checks.

Both Prisma contract emissions, planning, fresh PostgreSQL 17 migration, db verify, lexical SQL checks, lint, typecheck, git diff --check and 31 unit tests passed. Optional quiz integration skipped. Container removed. No persistent migrations, school frames, build or shadow verification. Realization rules and review of actual constructions remain pending.

Next M1.3 task is reconciliation of the curriculum draft with the shared lexical schema. Person and owned practice models remain open.

## Dec 27 · M1.3 curriculum reconciliation

Extracted only curriculum additions into prisma/drafts/curriculum.prisma. [Review](design/curriculum.md) separates course and source identity from lists, activities and competencies. scripts/check-curriculum-draft.sh assembles the offline review schema with the active lexicon. Shell syntax and Prisma 8.0.1 emission passed. Verified 11 tables, ordered membership key and optional same-lexeme sense FK. No active schema changes, migration, build, database tests or school data import in this step.

Next M1.3 decision is approval of CourseRun, CourseDay and SourceDocument including revision identity. Positive and nonblank checks remain proposed. Actual schedule dates are unknown.

## Dec 27 · M1.3 shared learning activities

Parent approved [ADR 005](decisions/005-learning-activities.md). Updated the plan, curriculum design, Prisma review fragment and scripts/check-curriculum-draft.sh. Proposed per-step mode, activity-level purpose and format, shared competency links and optional school alignment.

Offline Prisma 8 emission and contract assertions passed for all 15 draft tables, unchanged school kinds, mode values and activity links. No active schema, migration, build or runtime changes. Step content, publishing checks, recommendations and person-owned evidence remain pending.

Next M1.3 review remains CourseRun, CourseDay and SourceDocument. The learning activity decision does not approve those fields or the proposed revision policy.

## Dec 27 · M1.3 course and source identity review

Verified the local PDF headers for 3-2-1, 3-3-2 and 3-4-3 using PDFKit. [Curriculum design](design/curriculum.md) distinguishes full packet locators from the archived extract analysis. No content imported. Extended scripts/check-curriculum-draft.sh with unique key, optional date and source metadata checks and deletion restriction. Shell syntax, offline Prisma emission, assertions and git diff --check passed. No database or application changes.

Next M1.3 decision is approval of CourseRun, CourseDay and SourceDocument with distinct keys for separately referenced revisions and extracts. Calendar dates remain unverified.

## Dec 27 · M1.3 activity provenance approved

[ADR 006](decisions/006-activity-provenance.md), curriculum design, draft and offline assertions updated. Added lib/curriculum/activity-source.ts and five synthetic tests. Draft emission and assertions, lint, typecheck and 36 unit tests passed. Optional quiz integration skipped. No active schema change, build or database tests. Validator remains standalone. Native checks and import integration are pending.

Next M1.3 step is course and source storage review. Activity provenance approval leaves the course fields and source revision key policy open.

## Dec 27 · M1.3 curriculum identity

Implemented CourseRun, CourseDay and SourceDocument in prisma/schema.prisma and the curriculum_identity migration, snapshot and db ref. Updated the curriculum review fragment, draft checker and [design](design/curriculum.md). Independently referenced revisions and extracts receive distinct keys. The database blocks key changes. Importers still need to detect different material supplied under an existing key.

Prisma generation, planning, draft assertions, fresh disposable PG17 migration, db verify, scripts/check-lexical.sql and new scripts/check-curriculum.sql passed. Tested same-title sources, metadata correction, immutable and unique keys, positive instructional days and quarters, unknown dates and restricted course deletion. Container removed. Lint, typecheck, git diff --check and 36 unit tests passed. Optional quiz integration skipped. No build, shadow check, persistent migration or content import.

Next M1.3 review covers CurriculumList and CurriculumListMember, including same-language membership and stable source order.

## Dec 27 · M1.3 curriculum list review

Updated prisma/drafts/curriculum.prisma, scripts/check-curriculum-draft.sh and the [list design](design/curriculum.md). The handoff identifies repeated page 147 scope. No school entries imported. Offline emission and assertions passed for scoped list keys, ordered members, required lexemes, optional same-lexeme senses and three composite language references. No active schema, database migration, build or runtime changes.

Next M1.3 decision is approval of list and member identity, optional sense scope and language constraints. Single-position multi-sense entries remain an import design question.

## Dec 27 · M1.3 curriculum list storage approved

Promoted CurriculumList, CurriculumListMember and CurriculumListMemberSense to prisma/schema.prisma. Updated the draft, offline checker, curriculum_lists migration, snapshot, db ref, scripts/check-curriculum.sql and [design](design/curriculum.md). Multiple sense links share one source position. No links leave scope unspecified.

Prisma generation, planning, draft assertions, fresh disposable PG17 migration, db verify, lexical and curriculum SQL checks passed. Verified two meanings at one position, repeated lexemes, gaps, duplicate rejection, unrelated sense and member rejection, language enforcement and locator checks. Container removed. Lint, typecheck, git diff --check and 36 unit tests passed. Optional quiz integration skipped. No persistent migrations, build, shadow verification or school imports.

Next M1.3 review covers SchoolActivity, ActivitySection, SectionCurriculumList and SchoolItem under ADR 006. Import reconciliation and grading remain pending.

## Dec 27 · M1.3 school activity review

Updated curriculum draft, [design](design/curriculum.md), offline contract checks and lib/curriculum/activity-source.ts with synthetic coverage tests. Proposed required course, optional day and composite same-course links. Offline Prisma emission and assertions, lint, typecheck, git diff --check and 41 unit tests passed. Optional quiz integration skipped. No active schema edits, database checks or build. Prompt validation remains standalone.

Next M1.3 decision is approval of the four school activity models including unscheduled activities. Native coverage, source and numeric constraints remain pending.

## Dec 27 · M1.3 school activity storage approved

Promoted SchoolActivity, ActivitySection, SectionCurriculumList and SchoolItem to prisma/schema.prisma. Updated curriculum draft, offline checker, school_activities migration, snapshot, db ref, scripts/check-curriculum.sql and [design](design/curriculum.md). Course is mandatory and day optional. Composite keys protect course scope. Native checks and triggers protect provenance, prompt coverage and numeric bounds.

Prisma generation, planning, draft assertions, fresh disposable PG17 migration, db verify and both SQL suites passed. Verified unscheduled and uncoded activities, same-course list reuse, rejected foreign links, missing documents, invalid prompts, coverage downgrades and section moves. Two read committed clients confirmed a concurrent downgrade waited for a prompt insertion and then failed with 23514. Container removed. Lint, typecheck, git diff --check and 41 unit tests passed. Optional quiz integration skipped. No build, shadow verification, persistent migration or school import. Database checks cannot verify source authenticity.

Next M1.3 review covers Competency and SectionCompetency, followed by shared learning activities and person-owned practice.

## Dec 27 · M1.3 competency review

Updated [curriculum design](design/curriculum.md), prisma/drafts/curriculum.prisma and scripts/check-curriculum-draft.sh. Proposed shared skills and section-specific cognitive and knowledge dimensions with same-language constraints. Shell syntax, Prisma offline emission, composite key and relationship assertions and git diff --check passed. No active schema changes, database tests, build or school tagging.

Next M1.3 decision is approval of Competency and SectionCompetency. Shared learning activity fields and person-scoped evidence remain pending.

## Dec 27 · M1.3 competency storage approved

Promoted Competency, SectionCompetency, CognitiveLevel and KnowledgeType to the active Prisma schema. Updated the curriculum draft, checker, competencies migration, snapshot, db ref, scripts/check-curriculum.sql and [design](design/curriculum.md). Same-language skills can serve multiple course runs. Section demands remain independent of difficulty and learner evidence.

Prisma generation, planning, draft assertions, fresh isolated PG17 migration, db verify and both SQL suites passed. Synthetic tests varied one educational dimension at a time and rejected duplicate tags, language and course mismatches, blank titles, duplicate keys and deletion of a referenced skill. Container removed. Lint, typecheck, git diff --check and 41 unit tests passed. Optional quiz integration skipped. No build, shadow check, persistent migration or school tagging.

Next M1.3 decision is the proposed shared prerequisite relation. Learning activities and person-scoped evidence remain pending.

## Dec 27 · M1.3 prerequisite and competency state storage

[ADR 007](decisions/007-competency-state.md) records the approved separation. Updated curriculum design, active schema, competency_state migration, snapshot and db ref. Added scripts/check-competency-state.sql. Minimal Person requires an explicit test designation. Decision sources are categories only. No evaluator, automatic promotion, propagation or credential fields.

Prisma generation, planning, draft assertions, fresh disposable PG17 migration, db verify and all three SQL suites passed. Verified both directions of non-propagation, isolated test history, owner reassignment rejection, history protection, same-language dependencies and cycle rejection. Two read committed clients confirmed conflicting graph writes serialized and a cycle failed with 23514. Container removed. Lint, typecheck, git diff --check and 41 unit tests passed. Optional quiz integration skipped. No build, shadow check, real identities or persistent migration.

Next M1.3 review covers shared learning activities and steps. Assessment ownership, authorized server routes and cross-person request tests remain open. Storage isolation checks do not establish authorization.

## Dec 27 · M1.3 learning activity field review

Updated curriculum draft, [design](design/curriculum.md) and offline assertions. Added lib/curriculum/learning-steps.ts and synthetic tests for ordering and content eligibility. Proposed versioned definitions, instructional text or pinned template references, and step-specific competency demands. Prisma offline emission and relationship assertions, shell syntax, lint, typecheck, git diff --check and 45 unit tests passed. Optional quiz integration skipped. No active schema changes, build or database tests. Template lookup is a test fixture. No delivery, grading or state updates.

Next M1.3 decision is review of these learning activity fields and content rules before migration.

## Dec 27 · M1.3 learning activity storage approved

Promoted all five shared learning activity models to prisma/schema.prisma, leaving the draft as a pointer. Updated ADR 005, curriculum design, contract checker, learning_activities migration, snapshot, db ref and scripts/check-curriculum.sql. Pending revisions allow edits. Approval requires every step and target to participate in a demand. Reviewed content is frozen and an approved revision may be withdrawn.

Prisma generation, contract assertions, migration planning, fresh disposable PG17 migration, db verify, all three SQL suites, lint, typecheck, git diff --check and 45 unit tests passed. Checked revision uniqueness, optional school alignment, template references, demand scope, approval and withdrawal. Container removed. Optional quiz integration skipped. No build, shadow check, persistent migration or real content. Exact template resolution, language compatibility and delivery checks remain pending.

Next M1.3 review covers person-owned assessments, served item snapshots and response evidence. No learner-facing publication or automatic achievement updates.

## Dec 27 · M1.3 person-owned assessment proposal

Added [practice assessment design](design/practice-assessment.md), prisma/drafts/assessment.prisma and scripts/check-assessment-draft.sh. Proposed a single resumable run, immutable served content and one response per item. Hint counts persist on items to survive unfinished attempts. Learn uses acknowledgment without scoring. No automatic competency changes.

Shell syntax, offline Prisma contract emission, ownership path, item ordering and response identity assertions and git diff --check passed. No active schema changes, migration, runtime or authorization tests. Next M1.3 decision is approval of the five models and retry semantics before implementation.

## Dec 27 · M1.3 storage complete · M1 remains open

Promoted the five [practice assessment models](design/practice-assessment.md) to prisma/schema.prisma. Added practice_assessments migration, snapshot, db ref, active contract assertions, scripts/check-assessments.sql, lib/database/practice-response.ts and a restricted-login integration test. Updated draft pointer, README and plan. Required assessment owner, immutable served snapshots, final submissions, optional confidence, independent unsure and deferred feedback timestamps. No competency decisions or UX changes.

Prisma 8.0.1 contract generation, plan, clean disposable PG17 migration, db verify and repeat migration (no operations) passed. Lexical, curriculum, competency state and assessment SQL suites passed. Two concurrent clients obtained identical receipts for one stored response. Restricted login rejected cross-person submissions and conflicting retries. All 47 tests passed with TEST_DATABASE_URL. Lint, typecheck, production build and git diff --check passed. Removed disposable container. No persistent migrations, real identities or school imports.

Next M1.4 covers remaining environment verification, especially pg_jsonschema in the shadow database. M1.5 still requires identity fixtures and the full authorized assessment read/write service, including Parent review and protected feedback reads. The submission helper expects a trusted server identity. Browser restart and resume remain M3 work.

## Dec 27 · M1.4 complete · isolated migration verification

Reviewed the archived companion SQL against lexical_core and ADR 004. WordForm retains the closed v1 schema, native analysis uniqueness and JSONB path GIN index. Lexeme intentionally allows unforeseen inherent properties and excludes relational keys. Positive principal-part ordinals and the semantic hierarchy cycle guard cover the companion integrity rules.

Added npm run db:check in package.json, scripts/check-migrations.sh, README instructions and expanded scripts/check-lexical.sql. Direct inserts now check exact constraint names for malformed JSON, reserved fields and reordered duplicate analyses. Also checked cross-lexeme principal parts, positive ordinals and GIN eligibility with sequential scans disabled for the tiny fixture. This is not a performance benchmark.

Prisma 8.0.1 migration graph check, contract emission and all 14 migrations passed on three fresh databases in an isolated lab-image PostgreSQL 17 container. Verified public.pg_jsonschema 0.3.4 in development, independent shadow replay and restricted-owner test with administrative extension provisioning. All four SQL suites passed on each. Public schema dumps matched excluding owners and privileges. Repeat migration had no operations. All 47 Vitest tests including both integrations, lint, typecheck, shell syntax and git diff --check passed. Container removed. No persistent database, migration ref or school content changed. Build last passed at M1.3.

Prisma 8 plans offline. The shadow check is a separate clean replay. Stock Alpine lacks the extension. The lab image was verified locally, with earlier home lab extension evidence at the lexical checkpoint. No live deployment recheck or deployment upgrade this step.

Next M1.5 covers isolated development identities, synthetic seed and owner-scoped practice services including Parent read-only review. M1 gate remains open.

## Dec 27 · M1.5 complete · M1 local foundation gate passed

[ADR 008](decisions/008-development-practice.md) documents the local-only credential boundary. Added scripts/seed-practice.mjs, npm run db:seed:practice, lib/database/development-identity.ts, development-practice.ts, typed response conflict handling and app/api/dev/practice handlers. README documents local use. Updated practice design, roadmap and plan.

The idempotent seed creates two synthetic people and one fixture competency on an explicitly selected loopback test database. Parent is a test user. Student starts without practice or competency records. A single synthetic copy exercise exercises owner-scoped transactions. The review endpoint is Parent-only and read-only. No caller chooses an owner or sets a grade or achievement. No school material, real identities, persistent seed or deployment changes.

npm run db:check passed on a fresh disposable PG17 container including three matching schemas, all four SQL suites per database, repeat migration, two seed runs and 50 tests. The new handler tests use synthetic Request objects and real PostgreSQL connections. Verified invalid credentials, forged owner rejection, cross-person reads and writes, concurrent identical submissions, conflicting retries, populated review history, test isolation and production disablement. npm run lint, npm run typecheck, npm run build and git diff --check passed. Startup evidence is in M1.2. No live browser workflow or production authentication was tested. Temporary database removed.

M1 gate ready for Parent review. Stop here before M2.1. Next define lexical service contracts and verify school vocabulary sources, glosses and the fourth principal-part convention. Learner UI, general grading, production authentication and shared LAN safeguards remain pending.

## Dec 27 · M2.1 in progress · vocabulary validation

[ADR 009](decisions/009-zod-vocabulary-contracts.md) records the decision. Pinned Zod 4.6.7 in package.json and the lockfile. Added lib/contracts/latin and lib/contracts/vocabulary, tests, explicit TypeScript import support in tsconfig.json and an ignored local dry run in ingestion/validate-vocabulary.mjs. Back up that script separately. No database migration or vocabulary writes.

npm run db:check passed all 70 tests on disposable PostgreSQL, including migrated feature constraints and Zod JSON Schema checks. Offline npm test passed 66 with four database tests skipped. npm run typecheck, npm run lint, npm run build and git diff --check passed. Manually checked valid synthetic input and rejection of an empty object through the CLI.

M2.1 remains open for lexical repository/service integration and source verification. Homework packet PDF pages 137, 348 and 362 reference page 147. The references do not verify the textbook list, approved glosses or fourth principal-part convention. Obtain an authorized list and instructor examples before school-aligned import. Synthetic tests establish structural behavior only. M2.2 still needs stable persistent identity resolution, idempotent re-import tests and independently reviewed golden examples.

## Dec 27 · M2.1.2 · lemma

[ADR 010](decisions/010-latin-lemmas.md) records Latin WordNet citation conventions and verified API examples. Added lemmaV1 to the vocabulary contract, normalizeLatinLemma, indexed Lexeme.searchLemma and migration 20261227T2009_lemma_search with backfill and synchronization trigger. Added validator and database parity tests. No persistent database changes or school vocabulary imports.

npm run db:check passed on three fresh PG17 databases with 78 tests. Lint, formatting, typecheck, build and git diff --check passed. Existing populated database backfill was not independently exercised. WordNet identity mapping remains pending, especially for missing URIs. Next review inherentFeatures within M2.1.2.

## Dec 27 · M2.1.2 · inherent features review

Deferred to M2.1.3 for design review. Consider preserving Latin WordNet's original morpho tag alongside source identity, decoding verified positions as partial evidence and using that evidence to distinguish candidate lexemes. Account for missing URIs, overlapping tags and unknown codes. No source mapping table or decoder approved or implemented here. The later ADR 004 clarification allows the original lwnMorphology tag in inherentFeatures.

Parent confirmed that class accepts both jus and ius. Retain this as a specific accepted variant pair for the future answer policy. Broader spelling equivalence in search alone does not determine grading.

## Dec 27 · M2.1.2 · scalar inherent features implemented

Updated ADR 004, lib/contracts/latin, SQL fixtures, migration 20261227T2020_scalar_inherent_features and README. The npm migration target requires lexeme:inherent-v2 through app-target. Preserve lwnMorphology as an optional nonblank source tag. No decoding or grading behavior added.

All 105 tests passed with npm run db:check across three disposable PostgreSQL schemas. Offline 101 passed and four skipped. Typecheck, lint, formatting, build and git diff --check passed. No persistent migration or populated database upgrade performed. Next review Lexeme composition and incomplete classifications.

## Dec 27 · M2.1.2 · Lexeme domain contracts

Added lib/contracts/lexical/lexeme.ts and five tests. LexemeIdentity permits incomplete classification. Lexeme requires a nested Latin classification with the sole partOfSpeech discriminator. Both exclude searchLemma. The persisted classification in lib/contracts/latin/lexical.ts uses bigint senseId for preposition government while imports retain senseKey. No database changes.

npm test passed 106 tests with four database tests skipped. Typecheck, lint, Prettier and git diff --check passed. Next define LexicalSense, then PrincipalPart, WordForm and LexicalEntry. Repository mapping and source identity resolution remain pending.

## M2.1.2 · LexicalSense authority decision

Parent designated the course packet as authoritative for course meanings when other approved sources disagree. Approval alone does not select a course meaning. Keep sourceReference for traceability. Use explicit curriculum sense selections for assigned meanings and preserve verified instructor keys for specific assessments per ADR 001. A reference to a textbook page alone does not establish its glosses. Flag missing or disputed course evidence before strict grading. Selection logic remains to be implemented.

## Dec 27 · M2.1.2 · LexicalSense and LexicalGloss

[ADR 011](decisions/011-senses-and-glosses.md) records independent review and multiple attestations, named language codes and curriculum gloss selection. Updated Prisma schema, app-target and migration 20261228T0058_lexical_gloss. Preserved old columns read-only and copied legacy glosses as und/PENDING with source references. Added lib/contracts/lexical/lexical-sense.ts, vocabulary import v2 with v1 compatibility, private dry-run support and lib/lexical/eligibility.ts. The recall filter requires approved and sourced senses and glosses. School wording requires explicit gloss selections.

npm run db:check passed including synthetic populated upgrade, clean installs, matching disposable schemas, duplicate citation and mismatched selection checks and 125 tests. Offline 121 passed, four skipped. Lint, formatting, typecheck, production build, git diff --check and v2 dry run passed. No persistent migration, school imports or live exercise integration. Trusted sources, source identity reconciliation and ontology mappings remain deferred. Next M2.1.2 PrincipalPart, then WordForm and LexicalEntry.

## M2.1.2 · PrincipalPart course conventions confirmed by Parent

Nouns use nominative singular followed by genitive singular. Verbs use first-person singular present active indicative, present active infinitive, first-person singular perfect active indicative, then perfect passive participle. This resolves the open fourth-role question. Exact participle citation format, abbreviated citations and exceptional paradigms remain source-dependent. Pronouns begin in Q3 and their citation convention is unconfirmed. Apply ADR 004 role and ordinal rules. No principal-part role rows seeded yet.

## M2.1.2 · PrincipalPart implemented

[ADR 012](decisions/012-principal-parts.md) records six course roles, independent review and source attestations, optional form links and explicit missing states. Added principal-part contracts, shared review fields, vocabulary v2 validation and the school citation eligibility filter. Updated Prisma, app-target, migration 20261228T0118_principal_part_review and SQL checks.

npm run db:check passed all 137 tests, including a populated synthetic upgrade and fresh disposable PostgreSQL schemas. Offline 133 passed, four skipped. Typecheck, lint, formatting, production build and git diff --check passed. No persistent migration, live exercise integration or school content import. The citation format for participles and Q3 pronouns remains unverified. Next M2.1.2 WordForm, then LexicalEntry.

## M2.1.2 · WordForm domain contract

Added lib/contracts/lexical/word-form.ts and 13 synthetic tests. Both ingestion versions share wordFormEvidenceV1. Kept searchForm in persistence and preserved exact source spelling. lib/lexical/eligibility.ts now filters by lexeme and approval without choosing among ambiguous analyses. See docs/design/word-form.md. No schema changes or answer policy changes.

npm test passed 146 offline tests with four database tests skipped. Typecheck, lint, formatting and production build passed. git diff --check reported existing whitespace on vitest.config.ts line 5, left untouched. Next M2.1.2 LexicalEntry. Morphology realization and grading remain pending.

## M2.1.2 complete · LexicalEntry

lib/contracts/lexical/lexical-entry.ts composes a classified lexeme, senses with glosses, citations paired with their roles and word forms. It checks identity, uniqueness, language and part-of-speech scope, form links and preposition government. Empty collections and mixed review states are preserved. Unclassified rows use LexemeIdentity. Exercise eligibility remains separate.

Added 15 synthetic tests. npm test passed 161 offline tests with four database tests skipped. Typecheck, lint, formatting and production build passed. The existing trailing whitespace in vitest.config.ts line 5 remains untouched. No migration. M2.1 remains open. Next M2.1.3 review persistent source identities, ambiguous matches, conflict reporting and idempotent re-import before repository implementation.

## M2.1.3 in progress · lexical identity resolution

Added the read-only resolver and 11 synthetic tests in lib/lexical/identity-resolution.ts and its test file. Updated the roadmap and [identity design](design/lexical-identity.md). Verified source mappings are supplied by the caller. Candidate matches require review even for a unique spelling and matching tag. Retain homographs and report conflicting evidence.

Offline npm test passed 172 tests, four database tests skipped. Typecheck, lint, format and build passed. Existing vitest.config.ts whitespace remains. No migration or persistent re-import implemented. Next Parent decision under AGENTS.md section 7 is whether to add LexemeSourceIdentity with source-scoped keys and both reviewed spellings. Child identities and transactional re-import verification remain open.

## M2.1.3 · Verified lexeme mappings implemented

Parent approved LexemeSourceIdentity. Updated prisma/schema.prisma, migration 20261228T0128_lexeme_source_identity, app-target, lib/database/lexeme-source-identity.ts, resolver types, [identity design](design/lexical-identity.md) and integration tests. The source document and local key identify a single reviewed mapping. Store both spellings. Retries are idempotent and concurrent conflicting decisions cannot replace a link.

npm run db:check passed all 178 tests on disposable PostgreSQL. Offline 172 passed, six skipped. Typecheck, lint, formatting and production build passed. git diff --check still reports pre-existing whitespace in vitest.config.ts line 5. No persistent database changes, review UI or full batch ingestion. M2.1.3 remains open for source-local sense, gloss and form identity design.

## M2.1.3 · Sense resolution rules

Added lib/lexical/sense-resolution.ts and 15 synthetic tests. Require a resolved lexeme. Scope mappings to the source, entry and sense keys. Flag changes to reviewed wording. Show all same-lexeme candidates for review, even with identical translations. No automatic merges or approval changes. [Proposed mapping storage](design/lexical-identity.md) awaits Parent review under AGENTS.md section 7. No persistent changes.

Offline npm test passed 187 tests with six database tests skipped. Typecheck, lint, formatting and build passed. Existing vitest.config.ts whitespace remains. Next decide on LexicalSenseSourceIdentity, then verify persistent retries and conflicts before gloss and form identities.

## M2.1.3 · Verified sense mappings implemented

Parent approved LexicalSenseSourceIdentity and the v1 reviewed-evidence fingerprint. Added migration 20261228T0135_sense_source_identity, updated Prisma and app-target, shared incoming sense validation, repository and integration tests. See [identity design](design/lexical-identity.md). Verified correct parent and sense ownership, stale evidence detection, retry behavior, independent sources, unchanged approval status and concurrent conflicts.

npm run db:check passed 195 tests in disposable PostgreSQL. Offline 187 passed, eight skipped. Typecheck, lint, formatting and production build passed. git diff --check still reports pre-existing whitespace at vitest.config.ts line 5. No persistent migration or automatic mappings. Next M2.1.3 gloss identity, followed by word-form identity. Full batch re-import remains M2.2.

## M2.1.3 · Gloss lookup and resolution

Added lib/lexical/gloss-resolution.ts and 13 tests, plus read-only lookup and integration checks in lib/database/sense-source-identity*.ts. [Identity design](design/lexical-identity.md) describes exact sense/language/text reuse, review hints and blocking conditions. No database migration, automatic approvals or answer policy changes. Durable gloss edit history remains deferred.

npm run db:check passed 208 tests on disposable PostgreSQL. Offline 200 passed and eight skipped. Typecheck, lint, formatting and build passed. Existing whitespace at vitest.config.ts line 5 remains. Next M2.1.3 word-form identity. Batch persistence and re-import tests remain M2.2.

## M2.1.3 complete · Word-form identity resolution

Added lib/lexical/word-form-resolution.ts, lib/database/word-form-resolution.ts, 12 synthetic unit tests and database coverage for both import formats. See [identity design](design/lexical-identity.md). Form lookup is read-only. It preserves alternative analyses and review states and flags conflicting provenance and spelling collisions. No migration or grading changes.

npm run db:check passed all 221 tests on disposable PostgreSQL. Offline 212 passed and nine skipped. Typecheck, lint, formatting and build passed. Existing whitespace in vitest.config.ts line 5 remains untouched. Next M2.1.4 define repository interfaces around the implemented identity operations and remaining lookup needs. Durable tracking of form-key edits, transactional writes and end-to-end re-import remain outside this increment.

## M2.1.4.1 complete · Lexeme retrieval and search

Added [LexemeReader](design/lexeme-reader.md), validated criteria in lib/contracts/lexical/lexeme-reader.ts and PostgreSQL implementation in lib/database/lexeme-reader.ts. The three read operations preserve missing versus unclassified identities and all six classifications. Latin-only search defaults to exact spelling with 50 rows (maximum 200), offset zero and stable lemma, part of speech and ID order. No source precedence or curriculum filtering. No migration.

npm run db:check passed 234 tests on disposable PostgreSQL including synthetic homographs, normalized lookup, pagination and bigint sense IDs. Offline 224 passed, ten skipped. Typecheck, lint, formatting and production build passed. Existing whitespace at vitest.config.ts line 5 remains untouched. Next M2.1.4.2 sense and gloss retrieval.

## M2.1.4.2 complete · Sense and gloss retrieval

Added [SenseReader](design/sense-reader.md) in lib/contracts/lexical/sense-reader.ts and its PostgreSQL implementation in lib/database/sense-reader.ts. ID and parent lookups retain independent review states and citations. Exact gloss search preserves multiple matching senses. No ranking, eligibility changes or migrations.

Synthetic contract and database tests passed. npm run db:check passed all 242 tests on disposable PostgreSQL. Offline 231 passed and 11 skipped. Typecheck, lint, formatting and production build passed. Next M2.1.4.3 principal-part retrieval.

## M2.1.4.3 complete · Principal-part retrieval

Added [PrincipalPartReader](design/principal-part-reader.md) in lib/contracts/lexical/principal-part-reader.ts and lib/database/principal-part-reader.ts. Synthetic PostgreSQL coverage verifies ordinal order, role lookup, citations and explicit missing states. No migration or source precedence changes.

npm run db:check passed 243 tests on disposable PostgreSQL. Offline 231 passed and 12 skipped. Typecheck, lint, formatting and build passed. Next M2.1.4.4 word-form retrieval.

## M2.1.4.4 complete · Word-form retrieval

Added [WordFormReader](design/word-form-reader.md) in lib/contracts/lexical/word-form-reader.ts and lib/database/word-form-reader.ts. Exact and normalized searches retain alternative analyses. Both list methods support partial feature filters and review status. Normalized search depends on stored search keys. Prisma refactoring remains deferred until repository test coverage is established.

Synthetic contract and integration tests passed. npm run db:check passed all 252 tests on disposable PostgreSQL. Offline 239 passed and 13 skipped. Typecheck, lint, formatting and production build passed. Next M2.1.4.5 complete lexical-entry retrieval.

## Dec 27 · M2.1.4.5 complete · Lexical-entry retrieval

Added [LexicalEntryReader](design/lexical-entry-reader.md) in lib/contracts/lexical/lexical-entry-reader.ts and lib/database/lexical-entry-reader.ts with a batch gloss query in lib/database/sense-reader.ts. The pool reader uses a read-only repeatable-read snapshot and validates the assembled entry. Synthetic integration tests cover missing and unclassified identities, transaction isolation, rollback recovery, role and form links, mixed reviews and incomplete senses. Corrected the roadmap M1 summary to match its completed checklist.

npm run db:check passed 253 tests on disposable PostgreSQL. Offline 239 passed and 14 skipped. Typecheck, lint, formatting and production build passed. No school content imported. Next M2.1.4.6 curriculum vocabulary retrieval, followed by source identity and provenance retrieval. The December 29 M2 target is tight given remaining import, morphology, independent review and grading work. No new Parent decision needed tonight.

## Dec 27 · Pinned HW 3-2-1 exercise

[Bidirectional pronoun exercise](design/hw-3-2-1-pronouns.md) records 18 Latin prompts and the English-to-Latin example. Pending course review, including the number mismatch in ante nos and ambiguous cases. No production content or grading changes.

## Dec 27 · Release scope agreed

R1 covers bidirectional vocabulary quizzes and declension/translation drills. R2 covers sentence translation. Updated the roadmap and M3.6 checks. Next engineering step remains M2.1.4.6.

## Dec 28 · R2 sentence translation scope

Aligned the charter, roadmap and M4.5 with the R1 word and phrase limit for translation. R2 planning will evaluate a dedicated service after reviewing Parent's sentence-tree work. No architecture decision is needed for R1. Documentation only. Cross-checked release scope and passed git diff --check. Next remains M2.1.4.6 curriculum vocabulary retrieval.

## Dec 28 · Monorepo restructuring verified locally

Parent requested four services. [ADR 013](decisions/013-service-boundaries.md) records the split. Moved pages and the static lesson to apps/web, HTTP handlers and database code to apps/api, schema and PostgreSQL image to services/db, and Python FastAPI to services/translator. Shared TypeScript lives in lib. Updated workspace tooling, Docker builds, Compose, Prisma paths and [startup instructions](../README.md). The active migration graph, storage contract, data volumes and grading policy are unchanged.

Both Next.js builds, npm run typecheck, npm run lint and git diff --check passed. Offline Vitest passed 241 with 15 database tests skipped. After correcting the shared alias in Vitest, npm run db:check passed all 256 tests and the three isolated PostgreSQL migration checks. The new API tests cover validation, synthetic quiz creation, key exclusion and grading.

Built the app images and exercised the lab Compose stack on isolated networks with temporary PostgreSQL storage. Verified both health endpoints, student and admin pages, the static prototype, private quiz routes, a synthetic quiz through retrieval and grading, and LatinCy health and analysis. Verified the local production launcher forwards health and disables development practice. Stopped the test stack. No existing database was migrated. Browser interaction and shared-host release checks remain outstanding.

The optional translator profile provides analysis only. Sentence translation remains R2. No new school content or Parent decision. Resume M2.1.4.6 curriculum vocabulary retrieval in apps/api/database.

## Dec 28 · R2 Lessons

Added [Lessons](design/lessons.md) to the charter, roadmap and implementation plan as R2.L1–R2.L5. Parent specified Instructional, Guided and Independent phases in sequence. Checked the existing Lesson sentence collection and versioned LearningActivity steps against ADR 005. Reuse of those steps is proposed for R2.L1 review. No schema, runtime or LLM changes. Documentation links and git diff --check passed. R1 continues with M2.1.4.6.

## Dec 28 · M2.1.4.6 complete · Curriculum vocabulary retrieval

Added the [curriculum reader](design/curriculum-reader.md) in lib/contracts/vocabulary/curriculum-reader.ts and apps/api/database/curriculum-reader.ts with contract and PostgreSQL tests. Exact course and list keys retrieve Latin lists in one read. Repeated lexemes retain separate sense and gloss selections. Empty lists, missing lists and unspecified selections stay distinct. No school content imported, schema changes or grading changes.

npm run db:check passed all 264 tests on disposable PostgreSQL. Offline npm test passed 248 and skipped 16. Lint, targeted Prettier, typecheck, both application builds and git diff --check passed. No Parent decision needed. Next M2.1.4.7 source identity and provenance retrieval.

## Dec 28 · M2.1.4.7 complete · Source identity and provenance retrieval

Added [SourceReader](design/source-reader.md) in lib/contracts/vocabulary/source-reader.ts and apps/api/database/source-reader.ts with adjacent synthetic tests. Look up source documents by key or ID, resolve citation IDs in batches and retrieve verified Latin lexeme and sense mappings in either entry or lexeme scope. Preserved unknown metadata, exact spellings and entry-local review evidence. No migration, school content import or change to source authority or grading.

npm run db:check passed all 272 tests on disposable PostgreSQL. Offline npm test passed 255 and skipped 17. Lint, targeted Prettier, typecheck, both application builds and git diff --check passed. No Parent decision needed for this reader.

Next incomplete task M2.1. Verify the readers together with a synthetic curriculum-to-entry-to-citation lookup and check the authorized starter list and approved glosses before M2.2. School source coverage remains unverified.

## Dec 28 · M2.1 retrieval integration verified · source review open

Added apps/api/database/curriculum-provenance.integration.test.ts. The rollback-only synthetic check traces repeated list positions through lexical entry retrieval, separate source documents, verified mappings and the existing curriculum recall filter. npm run db:check passed all 273 tests. Offline npm test passed 255 with 18 skipped. Lint, targeted Prettier, typecheck, both builds and git diff --check passed.

Correction to the Dec 27 source assessment. Visual inspection and text comparison of the local homework packet on PDF page 348 confirm two identical 14-entry lists for Quizzes 3-2 and 3-3, labeled textbook page 147. Updated the roadmap and curriculum design. See [starter list review](design/quiz-3-2-vocabulary.md). No school records imported and no schema or grading changes.

Next incomplete task M2.1. Review the two number-specific entries, dual part of speech and acceptable English responses with Parent before school-aligned M2.2 import.

## Dec 28 · M2.1 vocabulary answer policy

Recorded Parent's packet-based single-definition rule and the specific finis and fines alternatives in the [starter list review](design/quiz-3-2-vocabulary.md). Checked the printed wording against packet page 348 and kept Parent guidance separate. Documentation only. No import, schema or runtime grading changes. M2.1 remains open for lexical mapping, including praeter. git diff --check passed.

## Dec 28 · M2.1 multiple lexemes per curriculum position verified

Parent approved [ADR 014](decisions/014-curriculum-member-lexemes.md). Updated services/db/prisma/schema.prisma, migration 20261228T1529_curriculum_member_lexemes, application target and snapshot, curriculum checks, reader v2, import contract v3, tests and design notes. The original member lexeme ID guarantees one required link at commit and conveys no ranking. V1 and v2 import files still validate. The new reader returns each link's own selections.

The first disposable upgrade used an intermediate hash that skipped the scalar-feature invariant. The pre-member-links test ref now requires the same invariant as app-target. npm run db:check passed all 283 tests, preserved populated positions and selections and matched all three isolated schemas. Offline npm test passed 265 and skipped 18. Curriculum contract checks, Prisma migration check, lint, Prettier, typecheck, both builds and git diff --check passed.

No persistent database migrated or school content imported. Next M2.1 review the finis and fines lexical identities and citation roles. Keep praeter at one position and verify contextual sense assignments before use. M2.2 persistence and idempotent import remain outstanding.

## Dec 28 · M2.1 noun number proposal

Recorded Parent's preference for BOTH on finis and PLURAL_ONLY on fines in the [starter list review](design/quiz-3-2-vocabulary.md). The current schema supports both. Confirm whether “ends” and “limits” apply to the plural of finis alongside the separate geographic entry before changing grading. Documentation only. git diff --check passed.

## Dec 28 · M2.1 noun number and answer policy confirmed

Parent confirmed both identities and all four alternatives for uncued fines. The [starter list review](design/quiz-3-2-vocabulary.md) separates learner-visible cues from internal selection. Documentation only. No runtime grading or import changes. Next M2.1 review plural citation roles for fines, finium. git diff --check passed.

## Dec 28 · Plural-only citations approved and M2.2 staging begun

Updated [ADR 012](decisions/012-principal-parts.md), lib/latin/principal-part.ts, vocabulary import validation, tests, SQL verification and migration 20261228T1550_plural_noun_citations. app-target retains the scalar feature invariant and now requires the plural roles. Verified the new local cluster before migration. No existing database changed.

[Packet staging report](design/quiz-3-2-vocabulary.md) records 14 positions, 15 identities, 26 citations, 13 candidate senses, 17 glosses, zero rejected rows and zero published items. Both printed copies matched. The private ingestion/packet.py, packet-import.mjs, run-packet.sh and check-packet.py remain Git-ignored. Rehearsal rolled back. Apply, replay and read-only check preserved the same IDs after the first commit. Direct SQL verified citation order, links and counts. Six malformed input checks passed. The new isolated ingestion database is running locally.

Added [ADR 015](decisions/015-ingestion-openapi.md), generated docs/openapi/ingestion.json and the opt-in development validation endpoint. Independent OpenAPI validation passed. npm run db:check passed all 297 tests and offline npm test passed 279 with 18 skipped. Lint, typecheck, both builds and git diff --check passed.

M2.2 remains open. Next review subtype evidence and candidate sense groups, including praeter, before promotion. Additional foundational vocabulary, broader re-import handling and independent golden review remain outstanding. No learner history or authorization changes.

## Dec 28 · M2.2 private importer preserved

Split the packet-specific adapter from ingestion/review-import.mjs. Added import-source.mjs, a JSON adapter, synthetic example, validation checks, a disposable database test, guide and allowlisted backup utility. The working scripts stay Git-ignored per ADR 001. Saved the reusable kit, checksum and original packet scripts in a private sibling backup directory. No new school content was loaded.

Verified a clean ZIP restore with npm ci, synthetic examples, packet extraction and the archive checksum. Existing packet readback retained the original identity digest. Six malformed packet cases, five synthetic rejection cases, two target guards and disposable PostgreSQL rollback, replay, stable-ID and collision checks passed. The generic adapter stages one list per source key and stops on existing lexical candidates. No automatic merges or practice publication. Next M2.2 review pending lexical subtypes and sense assignments.

## Dec 28 · M2.2 lexical classification and sense review

[Editorial findings](design/quiz-3-2-vocabulary.md#m22--editorial-review-accepted-for-pending-staging) and the private ingestion/packet-review.mjs and packet-review.json cover 14 positions, 15 classifications, 26 citation forms, 18 proposed senses and 20 gloss links. The offline report validates against the pinned packet and Latin classification contract. The private README includes replay instructions.

Read-only packet verification passed at the original staging digest. Automatic approval review rejected the database rehearsal because it would write unapproved content even inside a rollback transaction. No database changes, approvals or publication. The importer remains unchanged. npm run lint passed. npm test passed 279 with 18 skipped. No application or schema changes. Database application and integration checks remain unverified.

Next M2.2 obtain Parent acceptance of the proposed school readings and authorization to stage them as pending. Then verify transactional replay, provenance and answer handling before considering promotion. Independent golden review remains open.

## Dec 28 · M2.2 approved review staged privately

Parent approved pending staging only. The private packet importer now invokes ingestion/stage-review.mjs to apply or check the pinned report inside the import transaction. The private README and archive allowlist were updated. The report stays outside the portable archive. The review covers 15 classified identities across 14 positions, 26 principal parts, 18 senses and 20 English gloss links. Both preposition senses govern the accusative. No publication or learner writes.

After correcting verification order during sense splitting, rollback rehearsal passed. Apply, repeat apply and read-only check agreed on identity digest 9cde7ba7c9b06692041aea5755143fa347b3ffe1da37bcfa0ee6423d6d45eaca. Replay and readback returned UNCHANGED. Pending status and citations checked. Synthetic adapter checks, npm run lint and npm test passed (279 passed, 18 skipped).

Next M2.2 independently review golden examples and test the Parent answer policy, including uncued plurals and ambiguous reverse prompts. Student publication remains a separate decision.

## M2.4 · Parent answer worksheet prepared

The working copy is golden-answers-r1.md in the private sibling folder latin-tutor-private. The ignored ingestion copy is a blank template. Checked 68 unique row IDs, table widths, blank answer fields and identical initial copies. The prompts cover Quiz 3-1, both directions of the shared Quiz 3-2/3-3 list and edge cases. Parent will supply and review expected answers. M2.4 remains open. Next validate completed rows and keep uncertain cases on hold.

## M2.3 · Morphology engine handoff

Parent will implement [MorphologyEngine](../lib/latin/morphology-engine.ts) independently. Eight documented async stubs share existing word-form features and accept injected WordFormReader and LexicalEntryReader dependencies. No application wiring or linguistic behavior yet. Direct Node smoke checks verified all eight method-specific rejections. Prettier, npm run typecheck, npm run lint and npm test passed (279 passed, 18 skipped). M2.3 remains open. Suggested first implementation is lookupForms with a fake reader, then analyze with ambiguous fixtures. M2.4 expected answers remain independent.

## M2.5 · Quiz generation and scoring handoff

[QuizGenerator](../lib/exercises/quiz-generator.ts) accepts a source of reviewed candidates. [QuizScorer](../lib/grading/quiz-scorer.ts) accepts a versioned policy registry. The [shared item types](../lib/exercises/quiz.ts) separate server snapshots from public prompts. These are specifications for independent implementation. No sampling, grading, persistence, routes or release behavior changed. M2.5 remains open. Suggested first checks are seeded selection against reordered fixtures and frozen-answer evaluation with an unavailable policy.

Direct Node checks verified ten method-specific unimplemented errors. Typecheck, lint, edited-file Prettier and npm test passed (279 passed, 18 skipped).

## M2.4 · R1 private worksheet validation · 2026-12-28

Run `LATIN_GOLDEN=1 npm test -- lib/golden lib/grading/answers.test.ts` from the repository root. The opt-in suite in lib/golden reads ../latin-tutor-private/golden-answers-r1.md and ingestion/packet-review.json locally. Keep both inputs and any failure diffs private. Missing inputs fail an opted-in run. Synthetic reader and translation tests run without private files.

All 71 Parent-reviewed IDs passed structural checks including review state and attribution. The 14 forward positions and 19 reverse prompts agree with the pending packet report, including ordered citations, gender, plural restrictions and shared glosses. The 20 pronoun rows check alternative handling. The 18 edge rows cover paired spellings, wrong answers, macron normalization, sense exclusions and policy expectations. D13 records policy in its prompt. lib/grading/answers.ts now checks one or more separately supplied translations without splitting internal punctuation. No routes changed.

Parent confirmed teacher practice exam pronoun variants. Latin-to-English supplies the citation and gender and scores only English. English-to-Latin uses equal credit per requested component. Cognate clues are available in Learn and on request in Guided, excluded from Independent and Exam.

Verification passed for `LATIN_GOLDEN=1 npm test` (365 passed, 18 integration tests skipped), typecheck, lint, edited-file Prettier and API/web build. No database comparison, writes or publication. No Parent decision needed.

M2.4 remains open for runtime verification. D09 checks the reviewed unsupported expectation, D10 distinguishes the two spellings and D12 checks field counts. These checks do not establish actual morphology or partial scoring. Next M2.3 implement lookup and ambiguous analysis, then compare exact returned analyses and generated forms against R1, including irregular and unsupported requests. Verify component scoring and clue visibility when M2.5 is available.
