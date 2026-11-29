---
name: db-migration
description: Create a Prisma migration for both SQLite and Postgres in Focuslog. Use when changing apps/api/prisma/schema/models.prisma or when a migration fails or drifts.
---

# Database migration

Every schema change needs a migration for each provider, in `apps/api/prisma/migrations/sqlite` and `.../postgresql`.

1. Edit `apps/api/prisma/schema/models.prisma`, then run `pnpm -F @focuslog/api exec prisma format`.
2. With `DATABASE_PROVIDER=sqlite`, check `pnpm -F @focuslog/api exec prisma migrate status`, then run `pnpm -F @focuslog/api db:migrate --name <name>`.
3. Start a Postgres:
   `docker run -d --name focuslog-pg -e POSTGRES_USER=focuslog -e POSTGRES_PASSWORD=focuslog -e POSTGRES_DB=focuslog -p 5432:5432 postgres:17`
4. Run `db:migrate --name <name>` again with `DATABASE_PROVIDER=postgresql` and `DATABASE_URL=postgresql://focuslog:focuslog@localhost:5432/focuslog` set in the shell. Shell variables win over `.env`, because dotenv doesn't overwrite them.
5. Switch back to your provider and run `pnpm -F @focuslog/api db:generate`.
6. Commit both migrations together.

`migrate dev` asks before resetting a drifted database; in a non-interactive shell it hangs or fails instead. If `migrate status` shows the database out of sync, ask the user before resetting it.

Without a running database, a baseline can be created with `prisma migrate diff --from-empty --to-schema prisma/schema --script`.
