# Shared protocol

- Define the Zod schema first and derive the type with `z.infer`.
- Bump `PROTOCOL_VERSION` on any change an installed tracker couldn't handle: a removed or renamed field, a new required field, a tighter validation rule, or a changed meaning.
- Timestamps are positive integer epoch milliseconds.
- Query strings are text, so query schemas coerce numbers (`z.coerce.number()`).
- "Nothing there" is `null` inside a wrapper, such as `{ session: null }`, not a 404.
- Tracker requests never carry a `deviceId`; the API identifies the device from its API key.
