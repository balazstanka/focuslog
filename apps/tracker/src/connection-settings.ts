import { z } from "zod";
import { env } from "./env";
import { parseServerUrl } from "./server-url";
import { readStoredJson, writeStoredJson } from "./storage";

const DEFAULT_SERVER = "http://localhost:3000";
const CONFIG_FILE = "config.json";

const ConnectionSettingsSchema = z.object({
  server: z.string(),
  apiKey: z.string(),
});

export type ConnectionSettings = z.infer<typeof ConnectionSettingsSchema>;

export function resolveConnectionSettings(options: { server?: string; key?: string }) {
  const saved = readStoredJson(CONFIG_FILE, ConnectionSettingsSchema);
  const address = options.server ?? env.FOCUSLOG_SERVER ?? saved?.server ?? DEFAULT_SERVER;
  const server = parseServerUrl(address);
  // A saved key is a secret of the server it was saved with; never send it to another one.
  const savedKey = saved?.server === server ? saved.apiKey : undefined;
  return { server, apiKey: options.key ?? env.FOCUSLOG_API_KEY ?? savedKey };
}

export function saveConnectionSettings(settings: ConnectionSettings) {
  writeStoredJson(CONFIG_FILE, settings);
}
