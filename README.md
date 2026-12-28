# Lingua — Latin I tutor

Lingua is a private, self-hosted tutor for school assessment readiness and conceptual understanding. The initial goal is short, reliable vocabulary and morphology practice in a mobile-friendly browser, with Guided and Independent modes, feedback and progress that follows each student across devices.

## Monorepo

| Component | Location | Responsibility |
| --- | --- | --- |
| Web | [apps/web](apps/web) | Next.js pages, server actions and browser-facing endpoints |
| API | [apps/api](apps/api) | Next.js route handlers, quiz validation, grading, ownership and database access |
| Database | [services/db](services/db) | PostgreSQL 17 image and Prisma schema. The active Prisma 8 migration graph remains at [migrations](migrations). |
| Translator | [services/translator](services/translator) | Optional Python FastAPI and LatinCy analysis for future R2 work |
| Shared domain | [lib](lib) | TypeScript contracts, vocabulary fields and deterministic domain functions |

Use npm from the root with one lockfile. With a configured, migrated local database, run `npm ci`, `npm run db:generate` and `npm run dev`. The launcher starts the UI on loopback port 3000 and API on loopback port 3001. Only the API loads the root database environment files. Use `npm run build` and then `npm start` for local production-mode checks. See [architecture](docs/architecture.md) for the service boundaries.

## Current state

The existing Next.js [student page](apps/web/app/student/page.tsx) embeds the translation prototype and links to vocabulary quizzes. The repository also includes admin and API routes, PostgreSQL migrations and a local LatinCy service. These are development resources. The revised tutor's release gates remain unverified.

The [M1 foundation gate](docs/implementation-status.md) passed with synthetic fixtures and local-only practice access. M2 starts with lexical contracts and source verification after Parent review. Any learner-facing release requires M1–M3 and the M6 release checks. Paradigms, contextual contrasts and broader curriculum integration are preferred extensions.

## Quarter 3 priorities

Use [Latin I Homework 2026–2027](docs/Latin+I+Homework+2026-2027.pdf) as the primary authority. Prioritize **quiz preparation (pages 347–353)**, then **homework (pages 132–207)**. Preserve source references and distinguish quiz study specifications from actual quiz questions and tutor-generated practice.

Parent provides linguistic verification and resolves gaps after consulting the PDF. Parent uses LatinCy offline to assist review. Model output alone cannot approve an answer or exercise. Keep unverified material out of student practice.

## Grading requirements

- Preserve and display source macrons. Students may omit them.
- Require principal parts in the order taught by the course.
- Display English definitions as printed in the text and accept approved synonyms.
- Let students mark an answer **unsure**, including when they submit a guess. Count it as incorrect even if the answer matches, and prioritize it for focused review in later lessons. Record the submitted answer, uncertainty, grade and assistance separately.

## Accounts and persistence

Support multiple students and a parent persona with lightweight authentication. Enforce access on the server and require explicit authorization for parent access to student records. Each practice session belongs to one person. Keep responses, history and future practice selection separate for each student. Exclude test accounts from educational reporting and keep test practice independent of student progress.

Use one PostgreSQL database with Prisma and shared curriculum and lexical data. Preserve the existing JSON fields in [the Prisma schema](services/db/prisma/schema.prisma) for their original uses (`SentenceToken.morphology`, `AnalysisRun.output` and `StudentAttempt.stageAnswers`). For new work, use relational storage except for `lexeme.inherent_features` and `word_form.features`, which require versioned `pg_jsonschema` checks.

## Local development with Docker

For a **fresh lexical deployment**, use Compose 2.24.4+ and a new checkout with unused ports. After configuring .env in step 1, export these settings before any Compose commands in every shell, including for database setup.

```sh
export COMPOSE_FILE=docker-compose.yml:docker-compose.lab.yml
export COMPOSE_PROJECT_NAME=latin-tutor-lab
```

The override uses a separate PostgreSQL 17 Debian volume with pg_jsonschema, loopback ports and web and API images without source mounts. Rebuild after edits. The base Alpine service supports infrastructure checks only. Never attach its volume to Debian. For a lab smoke test after step 1, skip test provisioning and run

```sh
scripts/lab-compose.sh up -d --build --wait
scripts/lab-compose.sh exec -T api npm run db:migrate
scripts/lab-compose.sh exec -T api npx prisma db verify
curl -fsS http://127.0.0.1:3030/api/dbhealth
```

Use an SSH tunnel for browser access. Stop with `scripts/lab-compose.sh down` to retain the volume. Keep the previous checkout and cluster intact for rollback. Before any upgrade, save a pg_dump outside the checkout and validate restoration into a separate cluster.

Run these commands from the repository root on a trusted development machine. Start Docker Desktop or Docker Engine with Compose v2 or newer. The database setup script also requires a POSIX shell, npm and OpenSSL on the host. Use Node 24.11 or newer in the 24.x line for local tooling. Compose publishes ports on the host and uses development credentials. Keep this configuration off shared networks.

### 1. Check configuration

```sh
docker compose version
npm --version
openssl version
if [ ! -e .env ]; then
  (
    set -eC
    umask 077
    password=$(openssl rand -hex 32)
    {
      grep -v '^DATABASE_PASSWORD=' .env.example
      printf 'DATABASE_PASSWORD=%s\n' "$password"
    } > .env
  )
fi
docker compose config -q
```

This creates a private `.env` only when absent. Compose requires `DATABASE_USERNAME` and `DATABASE_PASSWORD`. Keep the username aligned with the existing database owner. On an existing volume, changing the environment alone does not rotate the role password. Use `docker compose exec database sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "\password"'` to change it interactively, update the private file to match and recreate services with `docker compose up -d --wait`. Never commit credentials or share rendered Compose output. Successful validation with `config -q` is silent.

The web service binds to `WEB_BIND_ADDRESS` (127.0.0.1) on `WEB_PORT` (3030) in both development and the lab. Keep it on loopback until authentication is in place. Check `DATABASE_PORT` (55432). PostgreSQL binds to `DATABASE_BIND_ADDRESS` (127.0.0.1) for host tools. Keep this default during development. A future remote reporting server requires a private interface and restricted firewall access.

Web reaches `api:3001` over the frontend bridge. Only the API joins the database and translator bridges. Neither the API nor the translator publishes a host port.

Keep the default database `latin_tutor` and schema `public` for the first run. Changing `DATABASE_DATABASE_NAME` does not rename a database on an existing volume.

### 2. Start the services

```sh
docker compose up -d --build --wait
docker compose ps
```

R1 starts web, API and PostgreSQL. To include the optional Python service and its LatinCy model, use the following commands. The first model load may take time. Check for `model_status` of `ready`.

```sh
docker compose --profile translator up -d --build --wait
docker compose exec -T api wget -qO- http://translator:8001/health
```

Use the same profile flag when stopping the full stack.

### 3. Verify connectivity

```sh
docker compose exec -T web sh -ec '
  for url in http://127.0.0.1:3000/api/health http://127.0.0.1:3000/api/dbhealth
  do
    attempts=0
    until wget -T 10 -qO- "$url"; do
      attempts=$((attempts + 1))
      if [ "$attempts" -ge 10 ]; then echo "Failed: $url" >&2; exit 1; fi
      sleep 2
    done
    echo
  done
'
```

A brief `Connection refused` during startup can resolve on retry. Expect `"status":"ok"` from both endpoints. The database check runs `SELECT 1`, so it can pass before tables exist. Check NLP's `model_status` separately. If it reports `not_installed`, check `LATINCY_MODEL` against the installed package. The first model load can take time.

If a request fails, retry after startup and inspect `docker compose logs --tail=50 web api database translator`. Use IPv4 loopback inside the web container if `localhost` fails. On the host, open [student practice](http://localhost:3030/student) or the [translation prototype](http://localhost:3030/prototype/index.html). Adjust the links if you changed the web port.

### 4. Provision development and test databases

```sh
npm run db:setup
```

This local-only host command checks the running Compose development database and creates a second database named by appending `_test`. Both use the same PostgreSQL service and volume. Repeat the command to check access again. It neither runs migrations nor loads data.

| Database (defaults) | Login | Purpose |
| --- | --- | --- |
| `latin_tutor` | `latin` | Persistent development work |
| `latin_tutor_test` | `latin_test` | Isolated automated tests |

The script generates `TEST_DATABASE_PASSWORD` in Git-ignored `.env.test.local`. Retain it with your local volume. Setup does not rotate an existing role's password. Connect test clients explicitly as `latin_test` to the test database. The ordinary development URL uses a PostgreSQL superuser and must never be used for tests. Setup removes default PUBLIC connection rights on both databases. Future non-owner logins need explicit grants. The script verifies the test login can connect to test and cannot connect to development.

### 5. Prepare database-backed pages when needed

Infrastructure verification ends at step 4. The API image includes the Prisma 8.0.1 contract generated at build time. Rebuild the API after schema changes. The [vocabulary page](http://localhost:3030/student/vocabulary) requires a migrated database. Use the default `public` schema. The contract names it explicitly.

Confirm the target before changing anything. The following commands use the development database inside Compose. Check the database and tables, then choose **one** path. Back up any existing data first.

```sh
docker compose exec -T database sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT current_database()" -c "\dt public.*"'
```

- **Empty development database** — run `docker compose exec -T api npm run db:migrate` to apply the baseline and lexical migrations.
- **Existing Prisma 7 database** — stop and plan baseline adoption separately. The current lexical contract differs from the original tables.
- **Already on Prisma 8** — review `docker compose exec -T api npm run db:status` before applying any new migrations.

Verify with `docker compose exec -T api npx prisma db verify`. These commands do not initialize the test database. Never replay the archived SQL in `services/db/prisma/migrations/` on a database managed by Prisma 8.

For new changes edit `services/db/prisma/schema.prisma`, run `npm run db:generate`, then `npm run db:plan -- --from app-target --name describe_change`. Review the generated operations in root `migrations/` before applying them. Commit the migration, snapshots and updated reference together. Host commands honor `DATABASE_URL`.

The npm migration command targets `app-target` so Prisma includes the scalar inherent-feature constraint even though it does not change the Prisma model. When adding a contract migration, advance this target to the reviewed contract with `npx prisma migration ref set app-target <new-contract-hash>` and verify that `migrations/app/refs/app-target.json` still requires `lexeme:inherent-v2` and `latin:plural-noun-citations-v1`. Run `npm run db:check` before deployment. Incompatible existing feature objects stop the migration for review. No feature values are removed or rewritten.

### Isolated migration verification

Run `npm run db:check` from the host with Docker running and dependencies installed. If the local extension-enabled image is missing, build it first with `scripts/lab-compose.sh build database`. The stock Alpine image does not include pg_jsonschema.

The check uses the pinned Prisma CLI and a fresh PostgreSQL 17 container with temporary storage and a random loopback port. It ignores configured database URLs and never advances migration refs. Prisma 8 plans offline, so the shadow check independently replays the same migration graph into a second empty database. A third database exercises the restricted test owner with pg_jsonschema preinstalled by the administrator.

All three runs check the installed extension, verify the Prisma contract, execute the rollback-only synthetic SQL suites and compare public schema definitions without owners or grants. The command repeats migration on the restricted database, seeds the synthetic practice identities twice and runs Vitest including ownership and integration tests. The container is removed on exit. This does not verify an existing deployment or upgrade its data.

### Local practice ownership smoke test

Run `npm run db:check` for the isolated M1.5 test. The disposable database receives a synthetic Parent (test user), Student (non-test designation to exercise isolation) and shared fixture competency. Neither identity starts with assessments. The test commits synthetic runs inside the disposable container only. Leave `M15_DISPOSABLE_URL` unset outside that harness.

For manual local development only, use a dedicated migrated test database with no real learner data. Set the following server-only values in ignored `.env.local` using separate outputs of `openssl rand -hex 32` for the two tokens.

```dotenv
PRACTICE_DATABASE_URL=postgresql://latin_test:<password>@127.0.0.1:55432/latin_tutor_test
PRACTICE_PARENT_TOKEN=<64 lowercase hex digits>
PRACTICE_STUDENT_TOKEN=<different 64 lowercase hex digits>
```

Run `npm run db:seed:practice` with Node 24, then `npm run dev -- --hostname 127.0.0.1` on the host. Seeding preserves existing matching fixtures and rejects conflicting IDs. IDs -1501 and -1502 are reserved for these synthetic people. Do not expose the dev server on a shared network.

Send the chosen credential in the Authorization header as a Bearer token. Keep it out of URLs and client bundles. The endpoints below are disabled in production. Their only exercise is a synthetic exact-copy fixture.

| Request | Behavior |
|---|---|
| GET /api/dev/practice | Own runs and competency progress |
| GET /api/dev/practice?id=1 | Own served items and responses for the given assessment |
| POST /api/dev/practice | JSON `{"action":"start"}` creates a run for the authenticated person |
| POST /api/dev/practice | JSON `{"action":"submit","itemId":"1","answer":"alpha","unsure":false}` submits an answer. Use a null answer and true unsure for an explicit skip. Confidence is optional. |
| GET /api/dev/practice/review | Parent-only Student progress and run list, including remediation activities |
| GET /api/dev/practice/review?id=1 | Parent-only Student assessment detail |

Use the returned assessment and item IDs in place of the example IDs. Parent review cannot submit answers or switch identities. No route sets competency state. Production authentication and the learner interface remain future work.

### Stop and resume

Run `docker compose stop` to stop the services and `docker compose up -d --wait` to resume. Repeat step 3 after restarting because the web process can take a few seconds to listen. Use `docker compose down` to remove containers and the network while retaining named volumes. Avoid `down -v` because it deletes stored databases. After dependency changes rebuild both app images with `docker compose up -d --build --wait`.

## Project guidance

The [project charter](docs/latin-tutor-project-charter.md), [roadmap](docs/roadmap.md) and [repository instructions](AGENTS.md) govern scope, release priorities and engineering practices. Follow the [Codex implementation plan](docs/latin-tutor-codex-implementation-plan.md) for task order and verification gates.

The original [architecture](docs/architecture.md), [Latin grammar conventions](docs/latin-grammar.md) and [sentence review workflow](docs/truthing-workflow.md) remain references for existing functionality where consistent with current guidance.

## Local vocabulary ingestion

The local `ingestion/` directory is Git-ignored and excluded from Docker builds. Preserve a separate private copy for new checkouts. Run from the project root with Node 24 and installed dependencies. Keep inputs outside the project. See [review and grading rules](docs/decisions/001-review-and-ingestion.md).

### Private API validation

[OpenAPI 3.1.1 document](docs/openapi/ingestion.json) · [design and verification](docs/decisions/015-ingestion-openapi.md)

For local development only, set `INGESTION_VALIDATION_TOKEN` in ignored root `.env.local` to a fresh 64-character lowercase hex value from `openssl rand -hex 32`. Start `npm run dev`. Send a JSON vocabulary batch (v1–v3) to `POST http://127.0.0.1:3001/internal/ingestion/vocabulary/validate` with the configured bearer token. This checks structure and domain constraints without writing content. Production and unconfigured servers return 404. The web proxy does not expose this operation.

### Adapting the private importer

In a local checkout with the private kit restored, use `ingestion/README.md` for the new-source walkthrough and `node ingestion/check-example.mjs` for a synthetic offline check. The generic command accepts a separate source profile and an extraction on stdin. It defaults to validation and requires a verified local target for database modes. Preserve a fresh private archive with `python3 ingestion/preserve.py` and keep the ZIP and checksum outside Git. The kit excludes credentials, documents, database contents and application migrations.

### Packet evidence

The private adapter reads the authorized PDF in place using pypdf and streams its evidence to Node. Run `bash ingestion/run-packet.sh` for offline validation or append `--check` to verify the isolated review copy. Set `PACKET_PYTHON` and `PACKET_PATH` to override local defaults. The adapter is pinned to the reviewed document, extraction and local cluster. A changed packet needs review. See [the staging report](docs/design/quiz-3-2-vocabulary.md). This workflow makes no practice or publication writes.

### Legacy quiz files

Each JSON file describes one quiz with stable `sourceId` and `quizId`, a `title`, boolean `reviewed` and `synthetic` flags and a `questions` array. Each question needs a stable `id`, `english`, `partOfSpeech` and canonical `answers` in [field order](lib/vocabulary/fields.ts). Use letters A–Z or a–z, digits, underscores and hyphens for identifiers. Include the source page or list reference in the source ID.

Validate with `node ingestion/import.ts /absolute/path/quiz.json`. After independent review, append `--apply` to publish reviewed, non-synthetic quizzes to the existing local development database (latin_tutor, user latin, 127.0.0.1 port 55432). The development importer reads DATABASE_USERNAME and DATABASE_PASSWORD from the local environment or private .env file. Review flags are operator attestations. Invalid batches are withheld. Identical imports are skipped. Changed quizzes require review and a new versioned ID.

## Development checks

With Node 22.18+ on the Node 22 line or Node 24.11+ on the Node 24 line, run `npm ci` and `npm run db:generate` from the project root. Docker builds also use the npm lockfile.

- `npm run lint` checks JavaScript, TypeScript and Next.js rules.
- `npm run typecheck` runs TypeScript without emitting files.
- `npm test` runs Vitest once. Use `npm run test:watch` during development.

Vitest runs connection configuration and normalization tests without PostgreSQL. To include the synthetic quiz and practice response integration tests, provide a migrated test database with a dedicated login. From the host, for the lexical override after step 4, run the following in a subshell. The migration command is for a fresh or already Prisma 8 managed test database.

```sh
(
  set -e
  . ./.env.test.local
  export TEST_DATABASE_URL="postgresql://latin_test:${TEST_DATABASE_PASSWORD}@127.0.0.1:55432/latin_tutor_test"
  DATABASE_URL="$TEST_DATABASE_URL" npm run db:migrate
  npm test
)
```

Adjust the port and test database name for custom settings. Both tests require the `latin_test` login and a database name ending in `_test`. The quiz test deletes its synthetic quiz. The practice response test rolls back its fixtures. See [practice assessment storage](docs/design/practice-assessment.md) for the contract and SQL checks.
