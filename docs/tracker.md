# Tracker connection

How a desktop tracker gets its key, connects to the server and sends activity.

## API key

1. On the web app's Devices page, **Add device** asks for a name and creates the device with its key.
2. The server generates the key: `flog_` plus 32 random bytes in base64url. It stores only the SHA-256 hash, in `Device.keyHash`. The key is random, so it needs no slow password hash.
3. The web app shows the key once, together with the command that starts the tracker. A lost key can't be recovered: delete the device and add it again.
4. Deleting the device revokes the key. The activity it recorded stays, without a device.

The key travels in the `Authorization` header. Use HTTPS outside a trusted network.

## Starting the tracker

```
pnpm tracker -s 192.168.1.50 -k flog_...
```

| Option                      | Meaning                                          |
| --------------------------- | ------------------------------------------------ |
| `-s`, `-server`, `--server` | Server: an IP address, a host name or a full URL |
| `-k`, `-key`, `--key`       | API key of this device                           |
| `-h`, `-help`, `--help`     | Show the help                                    |

- An option wins over the environment (`FOCUSLOG_SERVER`, `FOCUSLOG_API_KEY`, also from `apps/tracker/.env`), which wins over the saved config. The default server is `http://localhost:3000`.
- An address without `http://` or `https://` means http, on port 3000 unless it has a port. That is the web app's port; it proxies `/api` to the API. For HTTPS, pass the full URL.
- After the first successful connection, the server and the key are saved in `~/.focuslog/config.json`, so `pnpm tracker` is enough later.
- The saved key belongs to the saved server. With a different `-s`, the tracker asks for a key instead of sending the old one to another server.

## Rust tracker (prototype)

`apps/tracker-rust` has the same tracker as a native program, tested on Windows only. Build it with `cargo build --release` in that folder.

- `focuslog-tracker` sits in the tray. On the first start it asks for the server and the key; later it starts hidden and connects by itself. Closing the window only hides it; **Quit** in the tray menu stops it.
- `focuslog-tracker-cli` takes the options above.

Both use the same files in `~/.focuslog`, so switching needs no new key. Don't run them together with the TypeScript tracker: with the same key both record, and the time is stored twice. The Rust tracker refuses to start twice, but it doesn't notice the other one.

## Communication

The tracker always calls the server, so its computer needs no open port.

1. **Handshake**, `POST /api/tracker/handshake`: the tracker sends its protocol version and platform. The server finds the device and its user from the key, and answers with the device id, its time and the current session. The tracker repeats the handshake after every lost connection.
2. **Listening**, `POST /api/tracker/heartbeat` every 10 seconds: the answer carries the session this device should record, or `null`. A device counts as online for 30 seconds after its last contact.
3. **Recording** starts when the session is `running`, at most 10 seconds after the timer. It stops on a pause, when the session ends, and at its planned end even if the server is unreachable.
4. **Sending**, `POST /api/tracker/activities`: closed segments go up after each heartbeat, addressed to the session's id. The tracker never sends a user or device id.

Segments wait in `~/.focuslog/pending-<deviceId>.json` until the server takes them, so they survive an outage and a restart. Each has its own UUID, so sending one twice stores it once.

## Problems

| Situation                           | What the tracker does                                        |
| ----------------------------------- | ------------------------------------------------------------ |
| No key given or saved               | Says where to create one and exits                           |
| Wrong key, or the device is deleted | Prints `Authentication failed` and exits, also while running |
| Different protocol version          | Asks for an update and exits                                 |
| The address is not Focuslog         | Says so and exits; later in a run it retries                 |
| Server unreachable                  | Prints the address and the reason, retries every 10 seconds  |
| The server refuses a batch for good | Logs the reason and drops the batch                          |
