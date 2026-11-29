# API

## Structure

- One folder per feature in `src`, with a module, a controller and a service. Register each module in `app.module.ts`.
- Controllers stay thin: read the DTO and the session, call the service, return its result. Business logic and Prisma queries go in services.
- Inject `PrismaClient` from `src/generated/prisma/client` by type. `PrismaModule` is global and provides the same instance better-auth uses.
- Import injected classes as values, not with `import type`: dependency injection reads their decorator metadata.

## Running

`pnpm dev:api` runs `src/main.ts` through `scripts/register-swc.ts`, a Node module hook that compiles with SWC. Don't switch to `tsx`, the Nest CLI or `@swc-node/register`: esbuild doesn't emit decorator metadata, and TypeScript 7 has no JS compiler API.

## Rules

- Make a DTO with `class XDto extends createZodDto(XSchema) {}` from a `@focuslog/shared` schema. Never hand-write the schema in the API.
- Describe each response with `@ZodResponse({ type: XDto })`; the global serializer then strips fields the schema doesn't list. Give each controller `@ApiTags(...)`, and `@ApiCookieAuth()` when it needs a web session.
- `main.ts` uses `bodyParser: false` because better-auth has to read the raw body. `AuthModule` re-adds the JSON parser for every other route.
- Before using a better-auth plugin, check its API in the installed version.
- Mark public routes with `@AllowAnonymous()` and optional ones with `@OptionalAuth()`. Scope every query by `session.user.id`.

## Timer

- No background job ends sessions. Before every read or write, the service sets an expired `running` session to `finished` with `endedAt = plannedEndAt`. A paused session never expires, because resume moves `plannedEndAt`.
- A session that doesn't exist or belongs to another user is 404. A transition from the wrong status is 409.
- Run each operation in one `$transaction`.

## Database

- `DATABASE_PROVIDER` in `.env` picks `sqlite` or `postgresql`. Prisma doesn't accept `env()` in `datasource.provider`, so `prisma.config.ts` writes `prisma/schema/datasource.prisma` before every CLI command. That file is generated; never edit it.
- Each provider has its own migration folder in `prisma/migrations`. To change the schema, load the `db-migration` skill.
- better-auth owns the `user`, `session`, `account` and `verification` tables. The model named `Session` is the auth session; timer sessions are `FocusSession`.
- Store epoch milliseconds as `BigInt`, because Prisma `Int` is 32-bit. `JSON.stringify` throws on `BigInt`, so convert to `Number` at the API boundary.
- Avoid SQLite-specific SQL and raw queries that wouldn't run on Postgres or MySQL.
- Don't use Prisma `enum`; it maps to a different column type on each provider. Store a `String` and narrow it with the shared `z.enum`.
- `createMany({ skipDuplicates: true })` doesn't work on SQLite. Query the existing ids and insert only the missing rows, in one transaction.
- A user has at most one `running` or `paused` session. A portable schema can't express a partial unique index, and check-then-insert isn't safe under Postgres READ COMMITTED. So `FocusSession.activeUserId` holds the `userId` while the session is active and `null` once it ends, under a unique index. Clear it in the same update that ends the session, and turn a `P2002` on create into 409.
- Change status with `updateMany({ where: { id, status: { in: allowed } } })` and check `count`, so two concurrent requests can't both pass a status check.
