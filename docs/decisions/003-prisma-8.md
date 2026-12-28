# 003 · Prisma 8.0.1 for PostgreSQL 17

Adopt the Prisma 8 CLI and PostgreSQL runtime together before M1.3. Keep the eight models in `services/db/prisma/schema.prisma` using Prisma's [supported schema reader](https://www.prisma.io/docs/guides/upgrade-prisma-orm/postgresql-incremental). This preserves existing SQL compatibility and avoids rewriting the model while changing query APIs. The reader runs at generation time. No Prisma 7 runtime is required.

The emitted contract targets the public schema. Reject other namespace settings until a named schema has its own tested contract. The root migrations directory owns new migrations. Retain services/db/prisma/migrations as historical SQL. Use the [README](../../README.md) paths for an empty database or a matching Prisma 7 database. A baseline migration from empty and a verified existing schema both yield the same contract signature.

For rollback keep a database backup and matching application revision. Before any subsequent schema change, the Prisma 7 tables are unchanged by adoption. Restore from the backup if a later migration changes their shape. Do not replay both migration histories.
