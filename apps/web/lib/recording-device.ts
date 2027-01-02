"use client";

import { useSyncExternalStore } from "react";
import type { Device } from "@focuslog/shared";

const STORAGE_KEY = "focuslog.last-recording-device";

// A device id, null for "No recording", or undefined while nothing is chosen.
export type RecordingChoice = string | null | undefined;

const listeners = new Set<() => void>();

export function resolveRecordingDevice(
  devices: Device[],
  picked: RecordingChoice,
  lastDeviceId: string | null,
): RecordingChoice {
  if (devices.length === 0) {
    return null;
  }
  if (devices.length === 1) {
    return devices[0].id;
  }
  if (picked === null || devices.some((device) => device.id === picked)) {
    return picked;
  }
  return findDefaultDeviceId(devices, lastDeviceId);
}

function findDefaultDeviceId(devices: Device[], lastDeviceId: string | null) {
  const lastDevice = devices.find((device) => device.id === lastDeviceId);
  const onlineDevices = devices.filter((device) => device.isOnline);
  if (lastDevice?.isOnline || onlineDevices.length === 0) {
    return lastDevice?.id;
  }
  return onlineDevices.length === 1 ? onlineDevices[0].id : undefined;
}

function readLastDeviceId() {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function getServerSnapshot() {
  return null;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function saveLastDeviceId(deviceId: string) {
  try {
    window.localStorage.setItem(STORAGE_KEY, deviceId);
  } catch {
    return;
  }
  listeners.forEach((listener) => listener());
}

export function useLastDeviceId() {
  return useSyncExternalStore(subscribe, readLastDeviceId, getServerSnapshot);
}
