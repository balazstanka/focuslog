# Roadmap

When a step is done, mark it done and delete its spec below. From then on the code is the source of truth.

## Implementation order

1. Shared Zod schemas: activity, batch, handshake, heartbeat, session. _Partly done: the session schemas exist; activity, batch, handshake and heartbeat are missing, and the old `WindowSample` schemas are still there._
2. Prisma + SQLite, schema, first migration. _Partly done: better-auth tables, `FocusSession` and `SessionPause` exist; `Device`, `FocusSessionDevice` and `Activity` are missing._
3. better-auth in the API, Next.js proxy, login page, Swagger. _Done._
4. FocusSession and SessionPause API with work and break sessions, a date-range query for the day timeline, timer UI. _Done. The device picker comes with step 5._
5. Per-device API keys and device management on the web, tracker handshake. _Partly done: the `/devices` page exists as a skeleton with an empty state and a disabled "Add device" button; no API yet._
6. Heartbeat polling; the tracker starts and stops from session state.
7. Segment merging, idempotent upload, offline buffer, clock skew correction.

Later: device flow, WebSocket push, MySQL, roles and permissions, statistics page (it builds on the date-range query from step 4).

## Models (step 5)

- **Device**: one of the user's trackers. `id`, `userId` (indexed, not unique), `name`, `platform`, `lastSeenAt`, API key reference (unique). A new pairing adds a device. Deleting the user cascades to its devices, because users can delete their account.
- **FocusSessionDevice**: `sessionId`, `deviceId`, with a composite primary key. It lists the devices chosen for a session. A session with no rows here records on all of the user's devices.
- **Activity**: `id` (client-generated UUID, primary key), `sessionId`, `deviceId`, `startedAt`, `endedAt`, `appName`, `title`, `receivedAt`.

`Activity` rows stay raw per device and can overlap between devices. Statistics merge overlapping intervals, so two devices don't count twice. An `Activity` row never overlaps a `SessionPause` of its session, and it belongs only to a `work` session.

## Devices (step 5)

| Route                     | Behavior                                                                       |
| ------------------------- | ------------------------------------------------------------------------------ |
| `GET /api/devices`        | List the user's devices with `lastSeenAt`.                                     |
| `POST /api/devices`       | Create a device and its API key. Return the key once; it is never shown again. |
| `PATCH /api/devices/:id`  | Rename a device.                                                               |
| `DELETE /api/devices/:id` | Delete the device and revoke its key.                                          |

- `POST /api/sessions` gets an optional `deviceIds?: string[]`. They must all belong to the user; without them, all devices record.
- Web: list the devices, generate a key for a new one, delete one. A device is alive when its `lastSeenAt` is within the last 30 seconds.
- Web: when starting a timer, offer a device picker with all devices as the default. Send `deviceIds` only if the user narrowed the choice.

## Tracker authentication (step 5)

- Use the better-auth `apiKey` plugin. The user generates a key per device on the web app and puts it in that tracker's config. Pairing by code (`deviceAuthorization`) comes later.
- Tracker routes have their own API key guard and don't accept a web session.
- Identify the device from the API key. Never trust a `deviceId` from the request.

## Handshake and heartbeat (steps 5–6)

- `POST /api/tracker/handshake`: body `{ protocolVersion, deviceName, platform }`. If `protocolVersion` differs from `PROTOCOL_VERSION`, answer 426 with a message telling the tracker to update. Otherwise answer `{ deviceId, serverTime, session }`.
- `POST /api/tracker/heartbeat`: update `Device.lastSeenAt` and answer `{ serverTime, session: null | { id, status, startedAt, plannedEndAt } }`.
- In both, `session` is `null` if the active session is a `break` or doesn't include this device.

## Activity upload (step 7)

The tracker sends segments, not per-second samples. These replace the old `WindowSample` schemas:

```ts
export const ActivitySchema = z
  .object({
    id: z.uuid(),
    startedAt: z.number().int().positive(),
    endedAt: z.number().int().positive(),
    appName: z.string().min(1).max(256),
    title: z.string().max(1024),
  })
  .refine((a) => a.endedAt >= a.startedAt);

export const ActivityBatchSchema = z.object({
  sessionId: z.string(),
  activities: z.array(ActivitySchema).min(1).max(1000),
});
```

`POST /api/tracker/activities`:

- Reject the batch if the session is a `break` or doesn't include this device.
- Skip ids that already exist, so a resend is safe.
- Trim every activity to the session's time window and remove the time inside any `SessionPause`. This is mandatory: a tracker can keep recording until its next heartbeat, and an offline tracker doesn't know about the pause at all.
- Drop an activity that falls entirely inside a pause or outside the session.
- Split an activity that spans a pause. The first part keeps the client `id`; later parts get server-generated ids.
- Process the batch in one transaction, so a resend is still skipped by the first part's `id`.

## Adding MySQL (later)

1. Add `mysql` to the `DATABASE_PROVIDER` enum in `apps/api/src/config/database-env.ts`.
2. Add its driver adapter to `src/prisma/prisma-client.ts` and `apps/api/package.json`.
3. Create a `prisma/migrations/mysql` folder with a baseline migration (`prisma migrate diff --from-empty`).
