# Repository Guidelines

## Project Structure

- `app/` contains the Next.js App Router, including student and admin pages and API handlers. Put shared React components in `components/` and database, exercise, and grading logic in `lib/`.
- `prisma/schema.prisma` defines the PostgreSQL data model. The student page embeds the static prototype from `public/prototype/`.
- `services/latin-nlp/` contains the FastAPI service and its Python dependencies. Endpoint checks live in `postman/collections/Latin Tutor Endpoint Tests/`. See `docs/` for architecture, Latin grammar, and annotation review conventions.

## Build and Run

- `docker compose up --build` starts Next.js on port 3000, the NLP API on port 8001, and PostgreSQL on port 5432. Open `/student` on port 3000 to try the lesson.
- For host-side development, copy `.env.example` to `.env`, run `npm install` and `npm run db:generate`, then use `npm run dev` to start Next.js. Start only `database` and `latin-nlp` in Compose when running Next.js on the host.
- `npm run db:migrate` applies or creates development migrations. `npm run build` checks and compiles the production app, and `npm start` serves that build.

## Coding Style

Use two-space indentation in TypeScript and TSX, PascalCase for React components, and camelCase for functions and variables. Follow App Router filenames such as `page.tsx` and `route.ts`. Use four-space indentation and `snake_case` for Python functions and variables. Match surrounding formatting. The project uses strict TypeScript and has no dedicated lint or format script.

## Testing

Run `npm run build` for web changes. Run the relevant Postman requests against the local stack for endpoint changes, and name new requests descriptively, following `Analyze Sentence.request.yaml`. Check `/api/health` and `/api/dbhealth` on the web app and `/health` on the NLP service. Install the configured LatinCy model in the NLP environment before checking successful analysis. The repo defines no automated coverage threshold.

## Commits and Pull Requests

Use short, descriptive commit subjects, following examples like `Add Postman workspace auto-update workflow`. In the PR, summarize the change and verification, link related issues when available, and include screenshots for visible UI changes. Call out schema or environment changes reviewers need to reproduce locally.
