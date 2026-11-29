# Tracker

The tracker records only while the server says the user's timer is running on this device.

## Startup

1. Read the API key from the tracker's config.
2. Call the handshake with the key in a header.
3. On 426, stop and ask the user to update the tracker.
4. Compute the clock offset from `serverTime` and correct every timestamp with it.

## Heartbeat

Poll the heartbeat every 10–15 seconds. The `session` in the response controls the tracker:

| `session`                       | Action                                               |
| ------------------------------- | ---------------------------------------------------- |
| `running`                       | Record.                                              |
| `paused`                        | Close the current segment and stop recording.        |
| `null`, `finished`, `cancelled` | Close the current segment, upload the rest and stop. |

- The server hides breaks behind `null`, so the tracker never checks a session's `kind`.
- After a pause, a `running` response starts a new segment with a new UUID.
- The tracker learns about a pause only at its next heartbeat. The server removes anything recorded in that gap on upload, so the tracker doesn't compensate.

## Segments

- Merge time in the same active window into one segment instead of sending per-second samples.
- Generate a UUID for each segment and keep it across retries. The server uses it to skip duplicates.

## Offline

While the server is unreachable, keep recording until `plannedEndAt` and buffer segments locally. Upload them after reconnecting.
