# 002 · Read-only home lab reporting

Accepted as a future design on 2026-12-26. Implementation is deferred.

Latin Tutor keeps one operational PostgreSQL database and must work while the home lab reporting server is offline. The dedicated home lab PostgreSQL instance will initiate read-only queries through `postgres_fdw` against curated views in the tutor's `reporting` schema. This lets internal tables evolve independently and avoids maintaining replication during MVP development.

Expose course materials and authorized Student scores and progress. Preserve assessment context and exclude test activity from educational aggregates. Grant a dedicated source login access only to approved views, with no writes or direct application table access. Restrict network access to the reporting server and limit consumer access to authorized readers. Verify denied writes and unauthorized reads before enabling access.

Keep the configurable development database port for local tooling. Choose the private connection path at deployment based on host placement. Review reporting views once assessment storage stabilizes and revisit connectivity during release planning. Optional materialized views on the reporting server can support cached analytics if needed. Reporting is outside the M1.2 acceptance gate.
