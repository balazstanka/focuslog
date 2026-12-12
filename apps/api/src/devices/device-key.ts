import { createHash, randomBytes } from "node:crypto";

const KEY_PREFIX = "flog_";
const KEY_BYTES = 32;

export function generateDeviceKey() {
  return KEY_PREFIX + randomBytes(KEY_BYTES).toString("base64url");
}

// The key is random, so a fast unsalted hash is enough and lets us look a device up by it.
export function hashDeviceKey(key: string) {
  return createHash("sha256").update(key).digest("hex");
}
