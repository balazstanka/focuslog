# Focuslog

Pomodoro timer with desktop activity tracking. A pnpm monorepo:

- `apps/web`: Next.js. Login, timer UI, statistics. Gets all data from the API.
- `apps/api`: NestJS 11 (Express adapter, ESM) with better-auth and Prisma. Timer state, tracker connection, activity ingestion, database. Every route is under `/api`.
- `apps/tracker`: desktop tracker. Records only while the server says the user's timer is running.
- `packages/shared` (`@focuslog/shared`): all Zod schemas and their `z.infer` types. The single source of the protocol.

Next.js proxies `/api/*` to the API with rewrites, so the browser sees one origin and the better-auth session cookie needs no CORS setup.

Node 26 is required (`.nvmrc`).

## Commands

- `pnpm dev`: run every package in watch mode
- `pnpm dev:web`, `pnpm dev:api`: run one app
- `pnpm tracker -s <server> -k <key>`: run the tracker; see `docs/tracker.md`
- `pnpm typecheck`: typecheck the packages that have a `typecheck` script (`apps/web` has none)
- `pnpm -F @focuslog/web exec tsc --noEmit`: typecheck the web app
- `pnpm -F @focuslog/web lint`: lint the web app
- `pnpm -F @focuslog/web build`: production build; it also catches Cache Components prerender errors
- `pnpm format`, `pnpm format:check`: Prettier
- `pnpm -F @focuslog/api db:migrate`: create and apply a migration, then regenerate the client
- `pnpm -F @focuslog/api db:generate`: regenerate the Prisma client, for example after changing `DATABASE_PROVIDER`
- `pnpm -F @focuslog/api db:deploy`: apply existing migrations to a new database
- `docker compose -f docker-compose.dev.yml up --build`: run Postgres, the API and the web app in containers in watch mode, with the repo mounted. To use a Postgres you already run, add a gitignored `-f docker-compose.dev.local.yml` that disables `db` and sets the API's `DATABASE_URL`.
- `docker compose up -d --build`: production deploy of Postgres, the API and the web app, configured by the root `.env` (see `.env.example`). The API container applies the migrations on start. The tracker is not part of it.
- Swagger UI: `http://localhost:3001/api/docs` (or `:3000/api/docs` through the proxy); JSON at `/api/docs/json`

There is no test runner yet.

## Key decisions

- A user can have several devices, each with its own tracker and API key. Pairing adds a device.
- When starting a timer, the user can pick which devices record. If they pick none, all their devices record.
- Device API keys are our own, not from a better-auth plugin: random, shown once, stored as a SHA-256 hash.
- The tracker polls the server; the server never connects to it.
- Window titles are not filtered or excluded yet.
- The pause button keeps the same session. No activity from a paused period may be stored; the server enforces this on upload.
- Work blocks and breaks are both sessions, told apart by `kind` (`work | break`), so the dashboard can show how each day went. Every block is its own session; grouping blocks comes later.
- Timer durations are a per-browser preference in `localStorage` for now; server-side user settings come later.
- The web app starts the break when a work block finishes; the server never starts one on its own. Short and long breaks differ only in duration.
- Trackers record only during a `work` session. During a break the server tells them there is no session, and it rejects activity uploaded for a break.
- A "day" depends on the user's time zone, so clients send day boundaries as epoch milliseconds. The server knows no time zones.
- The server owns timer state. The web app and the tracker both read it from there.
- A session can run without a tracker; it then has no activity.
- Prisma on SQLite or Postgres, chosen by `DATABASE_PROVIDER` in `apps/api/.env`. Each provider has its own migrations. Avoid solutions specific to one database.
- Every API route requires a web session unless marked `@AllowAnonymous()`. Services scope queries by the session's user.
- Every user is a `user` or an `admin` of the whole instance, through better-auth's admin plugin. Admins manage users and open or close registration; they never see other users' activity.
- The first registered user becomes the admin. Registration is always open while there are no users.
- The API documents itself with OpenAPI, generated from the shared Zod schemas. Use the Swagger UI instead of Postman or Bruno.
- Timestamps are UTC epoch milliseconds.

## Documentation

- Each package has its own `CLAUDE.md` with the rules the code doesn't show.
- `docs/tracker.md` describes the device key, the tracker's options and how it talks to the server.
- `docs/roadmap.md` holds the implementation order and the spec of everything not built yet. When a step is done, delete its spec there; from then on the code is the source of truth.
- Skills in `.claude/skills` are only for recurring workflows: `db-migration` and `update-theme`.
- If your change makes a statement in a CLAUDE.md or docs file wrong, update it in the same change.

## Code style

### Comments

- Don't write comments by default. Names of functions and variables should explain the code.
- Don't write comments that restate what the code already says.
- Comment only the "why" when something isn't obvious: workarounds, counterintuitive decisions, constraints from an external API.
- No section-divider comments like `// --- Helpers ---`.
- Don't leave comments describing the change you just made.
- Write comments in English.

### Functions

- Use `function` declarations for named and top-level functions, including React components.
- Exception: NestJS modules, controllers, services, guards and DTOs are classes, because Nest's decorators and dependency injection need them. Their helpers are still `function` declarations.
- Use arrow functions only for short inline callbacks (`map`, `filter`, event handlers).
- Name functions after what they do (`closeCurrentSegment`, not `handleData`).
- Keep functions small and single-purpose; prefer early returns over nesting.
- Always use braces for `if` blocks, even for a single statement.

### TypeScript

- No `any`; narrow `unknown` instead.
- Derive protocol types with `z.infer`; don't hand-write duplicates.
- Validate every external input at the boundary with a shared Zod schema.
- Import local files without an extension (`./sessions.service`, not `./sessions.service.js`).
