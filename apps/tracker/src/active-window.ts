import { activeWindow } from "get-windows";
import { MAX_APP_NAME_LENGTH, MAX_TITLE_LENGTH } from "@focuslog/shared";
import { describeError, log } from "./log";

const UNKNOWN_APP_NAME = "Unknown";

export type WindowInfo = { appName: string; title: string };

let lastErrorMessage: string | null = null;

export async function readActiveWindow(): Promise<WindowInfo | null> {
  try {
    const window = await activeWindow();
    lastErrorMessage = null;
    if (!window) {
      return null;
    }
    return {
      appName: toStorableText(window.owner.name, MAX_APP_NAME_LENGTH) || UNKNOWN_APP_NAME,
      title: toStorableText(window.title, MAX_TITLE_LENGTH),
    };
  } catch (error) {
    reportOnce(describeError(error));
    return null;
  }
}

// Postgres rejects NUL characters and broken surrogate pairs, which would block every later upload.
function toStorableText(text: string, maxLength: number) {
  return text.replaceAll("\0", "").slice(0, maxLength).toWellFormed();
}

function reportOnce(message: string) {
  if (message !== lastErrorMessage) {
    lastErrorMessage = message;
    log(`Could not read the active window: ${message}`);
  }
}
