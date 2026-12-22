@AGENTS.md

# Web app

## Data

- Get all data from the API through the `/api/*` rewrite with same-origin paths, so the session cookie works without CORS. The web app never touches the database.
- Validate every API response with its shared schema. Browser code uses `fetchFromApi` from `lib/api.ts`.
- Client components use TanStack Query. Keep a feature's queries, mutations and query keys in one `lib/<feature>-api.ts`; components never call `useQuery` with an inline key.
- Account changes (name, password, deleting the account) and user management (`authClient.admin`) call better-auth through `authClient`; the API has no routes of its own for them. The exception is setting a first password for a user who signed up with GitHub: better-auth allows that only on the server, so it goes through `POST /api/users/me/password`.
- Whether the user has a password comes from `hasPassword` in `lib/accounts-api.ts`. Users who signed up with GitHub have none, so the settings must not ask them for one.
- Hiding admin UI from other users is only convenience; the API enforces the role.
- A server fetch at request time awaits `connection()` outside any `try`, so a `catch` can't swallow the Cache Components prerender abort.

## Time and browser state

- Never read the clock or `localStorage` during render; use `useNow` from `lib/use-now.ts`. This avoids hydration mismatches and keeps the prerender working.
- Format times and dates only in the browser, so they follow the user's locale and time zone.

## Timer

- Derive the remaining time from `plannedEndAt`; a client-side countdown is never the source of truth.
- The server closes an expired session lazily and the browser clock can run ahead, so polling speeds up when the countdown reaches zero.
- Ask for notification permission on a Start click: browsers allow the request only from a user action.

## Styling

- Build UI from the shadcn/ui components in `components/ui`. Add new ones with `pnpm dlx shadcn@latest add <name>` from `apps/web`, then check that the generated imports use `@/lib/utils`, not a bare `"cn"`.
- Use only theme tokens for color (`bg-primary`, `text-muted-foreground`). No hex values or Tailwind palette colors.
- Dark mode uses `next-themes` with the `class` attribute. To change the theme, load the `update-theme` skill.
