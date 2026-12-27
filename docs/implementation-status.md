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
