# 013 · Monorepo service boundaries

Accepted December 28, 2026 following Parent's request for four services.

Keep a single repository with independently runnable web and API apps, one PostgreSQL service and an optional Python translator. Reuse Next.js route handlers for the API to preserve the existing practice logic and HTTP contracts. A new backend framework would require porting these handlers and maintaining another runtime. Keeping Prisma in web would prevent isolating database credentials and business rules.

Share deterministic TypeScript code in lib. Keep the Prisma CLI configuration and active graph at the repository root to preserve migration history and tooling. Retain separate development and lab volumes. Use the translator Compose profile so web and API startup do not depend on the model.

The split adds an HTTP hop and a second Node process. Validate responses at the web boundary and verify the two services together. Keep internal endpoints private. R2 will determine how sentence-tree analysis and translation checks fit the Python service.
