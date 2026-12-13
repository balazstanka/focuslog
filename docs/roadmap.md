# Roadmap

When a step is done, mark it done and delete its spec below. From then on the code is the source of truth.

## Implementation order

1. Shared Zod schemas: activity, batch, handshake, heartbeat, session. _Done._
2. Prisma + SQLite, schema, first migration. _Done._
3. better-auth in the API, Next.js proxy, login page, Swagger. _Done._
4. FocusSession and SessionPause API with work and break sessions, a date-range query for the day timeline, timer UI. _Done._
5. Per-device API keys and device management on the web, tracker handshake, device picker. _Done._
6. Heartbeat polling; the tracker starts and stops from session state. _Done._
7. Segment merging, idempotent upload, offline buffer, clock skew correction. _Done._

How the tracker connects is described in [tracker.md](tracker.md).

Later: the rest of the Rust tracker (Linux X11, Wayland, downloadable builds), pairing by code (device flow), WebSocket push, roles and permissions, statistics page (it builds on the date-range query from step 4).

## Statistics (later)

`Activity` rows are raw per device and can overlap between devices. Statistics must merge overlapping intervals, so two devices don't count twice.
