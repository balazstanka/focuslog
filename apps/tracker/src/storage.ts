import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import type { z } from "zod";
import { describeError } from "./log";

const STORAGE_DIR = path.join(homedir(), ".focuslog");

export function readStoredJson<T>(fileName: string, schema: z.ZodType<T>): T | null {
  const filePath = path.join(STORAGE_DIR, fileName);
  try {
    return schema.parse(JSON.parse(readFileSync(filePath, "utf8")));
  } catch (error) {
    if (!isMissingFile(error)) {
      console.error(`Ignoring unreadable ${filePath}: ${describeError(error)}`);
    }
    return null;
  }
}

// Renaming is atomic, so a crash while writing can't leave a half-written file behind.
export function writeStoredJson(fileName: string, value: unknown) {
  const filePath = path.join(STORAGE_DIR, fileName);
  const temporaryPath = `${filePath}.tmp`;
  mkdirSync(STORAGE_DIR, { recursive: true, mode: 0o700 });
  writeFileSync(temporaryPath, JSON.stringify(value), { mode: 0o600 });
  renameSync(temporaryPath, filePath);
}

function isMissingFile(error: unknown) {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}
