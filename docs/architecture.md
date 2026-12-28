# Architecture

The [monorepo decision](decisions/013-service-boundaries.md) splits the two Next.js applications at an HTTP boundary. Both use the root npm lockfile and shared TypeScript domain code.

## Browser and API

The browser talks to web. Server-rendered pages and server actions call the API over the server-only `API_URL` (default `http://127.0.0.1:3001`). The web proxy forwards only health, database health and the existing development practice endpoints. The API retains the development token checks and production exclusion. Admin and student pages still require authentication before shared use.

The API handles quiz creation and listing at `/internal/quizzes`, shuffled prompt retrieval at `/internal/quizzes/[id]` and grading at `/internal/quizzes/[id]/grade`. Retrieval omits the answer key. The custom request header on writes prevents ordinary browser form posts. It does not authenticate users. Keep these routes private.

## Storage and translation

The API owns Prisma and PostgreSQL communication for the applications. Database tooling runs from the repository root or the API container. PostgreSQL retains its existing Compose service name and volume names. See [setup and verification](../README.md) for the separate Alpine and extension-enabled lab configurations.

The optional translator provides FastAPI health, single analysis and bulk analysis on port 8001. LatinCy output remains a review candidate. The static lesson at `/prototype/index.html` still works independently. Sentence translation, tree representation and grading are R2 design work. No learner content is sent to the Python service by the applications.
