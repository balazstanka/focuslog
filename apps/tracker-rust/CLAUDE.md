# Rust tracker

A native version of `apps/tracker` with the same protocol, behavior and files. `docs/tracker.md` describes the connection and the error cases.

## Commands

Run them in this folder; pnpm doesn't know about it.

- `cargo run`: the tray app
- `cargo run --bin focuslog-tracker-cli -- -s <server> -k <key>`: the command line version
- `cargo test`, `cargo clippy --all-targets -- -D warnings`, `cargo fmt`
- `cargo build --release`: both programs, in `target/release`

Set `USERPROFILE` (on Linux `HOME`) to another folder to test without your real connection.

## Structure

- The library holds everything except the user interface. `engine.rs` runs the tracker and reports `Event`s; the two programs in `src/bin` only show them.
- The tray app runs the engine on its own thread. Touch Slint objects only on the main thread, through `upgrade_in_event_loop`.
- `recorder.rs` does no I/O and gets the time as a parameter, so its rules are unit tested.

## Rules

- `protocol.rs` is written by hand from `packages/shared`. Change both together.
- Keep the rules in `apps/tracker/CLAUDE.md` too: server clock, segment UUIDs, what stops the tracker and when a batch is dropped.
- `~/.focuslog` is shared with the TypeScript tracker, so keep the file formats the same.
- Text limits count UTF-16 units, because the server checks them in JavaScript.
- Don't hold the recorder's or the outbox's lock during a request or while reading the window.
- Slint is used under its royalty-free license, which requires the `AboutSlint` widget in the About view.
- `x-win` cuts Windows titles at 254 characters and leaves the name of some programs empty; `active_window.rs` makes up for both.
