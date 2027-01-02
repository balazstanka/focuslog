# Focuslog

Focuslog is a self-hostable focus timer that also tracks how you spend your time. You start a work block on the web, and a small tracker on your computer records which apps and windows you use until the block ends. Everything it records stays on your own server.

## Key features

- **Self-hostable**: one Docker Compose file starts the server side, with Postgres
- **Pomodoro timer**: work blocks and breaks with your own durations, pause and resume
- **Activity tracking**: records the active app and window, only while a work block is running
- **Paused means paused**: nothing from a pause or a break is stored
- **Several devices**: each computer has its own key, and you pick which one records a work block
- **Works through outages**: the tracker keeps recording and sends the rest when the server is back
- **Timeline**: your work blocks and breaks by day, week and month

## Getting started

You need Node 26 and pnpm.

```sh
pnpm install
cp apps/api/.env.example apps/api/.env
```

Set `BETTER_AUTH_SECRET` in `apps/api/.env` to a random text of at least 32 characters, then:

```sh
pnpm -F @focuslog/api db:deploy
pnpm dev:api
pnpm dev:web
```

Run the last two in separate terminals, then open http://localhost:3000 and register. The first registered user becomes the admin, so on a public server register right after the deploy. Admins manage the users and can close registration on the **Admin** page.

## Connecting the tracker

Add your computer on the **Devices** page, then start the tracker with the key you get:

```sh
pnpm tracker -s localhost -k <key>
```

The tracker sends the titles of your windows to your server, without filtering them. More in [docs/tracker.md](docs/tracker.md).

## Deployment

Copy `.env.example` to `.env`, fill it in, and run `docker compose up -d --build`. It starts Postgres, the API and the web app. The tracker runs on your own computer.

To let people log in with GitHub, create a GitHub OAuth app and set `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` in `.env`; the comments in `.env.example` show the URLs to enter.

## Future plans

- Statistics about the recorded activity
- A simpler, faster tracker, possibly rewritten in Rust

The full list is in [docs/roadmap.md](docs/roadmap.md).

## License

[MIT](LICENSE)
