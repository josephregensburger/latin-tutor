# 008 · Local development identities and practice access

M1.5 local implementation. [ADR 001](001-review-and-ingestion.md) governs review rights.

The prototype binds two distinct server-only bearer tokens to fixed synthetic identities in a dedicated loopback test database. The Parent fixture has the test designation. That flag alone grants no privileges. The Student fixture exercises the non-test path with synthetic content only. Identity is separate from the Person table and comes from the credential on each request. The prototype refuses production, default application database fallback and missing or shared tokens.

Personal practice routes derive the owner from the caller. The Parent review route selects the configured Student identity and executes a read-only transaction. A caller cannot choose an owner, assign a grade or submit a competency decision. Both read paths exclude unserved prompts and accepted answers and mask unfinished Exam results. Reads do not update progress, hint counts or feedback timestamps.

An unauthenticated profile selector would allow impersonation. Production authentication and shared-network exposure are outside this milestone. Local bearer tokens have no built-in expiry, so restrict the development server to loopback, use synthetic data only and replace credentials to rotate them. The existing prototype pages remain separate.

The service creates one synthetic copy exercise per run. Only that fixture uses the exact-match check. All item creation and submission operations run in transactions, with owner-scoped locking on submission. Reviewed school content, production grading, resumable UI and adaptive selection remain later work.
