"use client";

import { useSyncExternalStore } from "react";
import { z } from "zod";

const STORAGE_KEY = "focuslog.timer-settings";

const MinutesSchema = z.number().int().min(1).max(240);

const TimerSettingsSchema = z.object({
  workMinutes: MinutesSchema,
  breakMinutes: MinutesSchema,
});

export type TimerSettings = z.infer<typeof TimerSettingsSchema>;

export const DEFAULT_TIMER_SETTINGS: TimerSettings = { workMinutes: 25, breakMinutes: 5 };

const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedSettings = DEFAULT_TIMER_SETTINGS;

function readRawSettings() {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function parseSettings(raw: string | null) {
  if (raw === null) {
    return DEFAULT_TIMER_SETTINGS;
  }
  try {
    return TimerSettingsSchema.parse(JSON.parse(raw));
  } catch {
    return DEFAULT_TIMER_SETTINGS;
  }
}

// useSyncExternalStore needs a stable snapshot, so the parsed value is reused until the
// stored string changes.
function getSnapshot() {
  const raw = readRawSettings();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedSettings = parseSettings(raw);
  }
  return cachedSettings;
}

function getServerSnapshot() {
  return DEFAULT_TIMER_SETTINGS;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function saveTimerSettings(settings: TimerSettings) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(TimerSettingsSchema.parse(settings)));
  } catch {
    return;
  }
  listeners.forEach((listener) => listener());
}

export function isValidMinutes(value: number) {
  return MinutesSchema.safeParse(value).success;
}

export function useTimerSettings() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
