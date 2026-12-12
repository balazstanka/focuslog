# Tracker

The tracker records only while the server says the user's timer is running on this device. `docs/tracker.md` describes its options, the connection and the error cases.

## Session state

- The `session` in the heartbeat controls the recorder: `running` records, anything else closes the current segment and stops.
- The server hides breaks behind `null`, so the tracker never checks a session's `kind`.
- The tracker learns about a pause only at its next heartbeat. The server removes anything recorded in that gap on upload, so the tracker doesn't compensate.
- While the server is unreachable, it keeps recording until `plannedEndAt`.

## Segments

- Time in the same active window is one segment, cut after 5 minutes so that a crash loses little.
- Two samples more than 10 seconds apart mean the computer slept; that gap belongs to no segment.
- Keep a segment's UUID across retries. The server uses it to skip duplicates.
- Take timestamps from the server clock in `clock.ts`, never from `Date.now()`.

## Errors

- Only a problem the user has to fix may stop the tracker. Everything temporary retries on the next heartbeat.
- Drop a batch only when the server refuses it for good; otherwise it stays in the outbox.
