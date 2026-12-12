import { setTimeout as sleep } from "node:timers/promises";
import type { TrackerSession } from "@focuslog/shared";
import {
  createApiClient,
  NotFocuslogError,
  RequestRejectedError,
  ServerUnreachableError,
} from "./api-client";
import { createServerClock } from "./clock";
import { saveConnectionSettings, type ConnectionSettings } from "./connection-settings";
import { describeError, log } from "./log";
import { createOutbox, type Outbox } from "./outbox";
import { createRecorder } from "./recorder";

const HEARTBEAT_INTERVAL_MS = 10_000;
const SAMPLE_INTERVAL_MS = 1_000;

export async function runTracker(settings: ConnectionSettings, stopSignal: AbortSignal) {
  const api = createApiClient(settings);
  const clock = createServerClock();
  const recorder = createRecorder(clock, (sessionId, segment) => outbox?.add(sessionId, segment));
  let outbox: Outbox | null = null;
  let isConnected = false;
  let lastStatus: string | null = null;

  function reportStatus(status: string) {
    if (status !== lastStatus) {
      lastStatus = status;
      log(status);
    }
  }

  // Reconnecting repeats the handshake, because the server may have been updated meanwhile.
  async function contactServer() {
    if (isConnected) {
      return clock.syncWith(api.heartbeat);
    }
    const handshake = await clock.syncWith(api.handshake);
    if (!outbox) {
      outbox = createOutbox(handshake.deviceId, api);
      saveConnectionSettings(settings);
    }
    isConnected = true;
    log(`Connected to ${settings.server}.`);
    return handshake;
  }

  async function exchangeWithServer() {
    try {
      const { session } = await contactServer();
      recorder.setSession(session);
      reportStatus(describeSession(session));
      await outbox?.upload();
    } catch (error) {
      const isFirstContact = outbox === null;
      if (!isTemporary(error, isFirstContact)) {
        throw error;
      }
      isConnected = false;
      reportStatus(`${describeError(error)}. Retrying every ${HEARTBEAT_INTERVAL_MS / 1000} s.`);
    }
  }

  async function uploadRemaining() {
    if (!isConnected) {
      return;
    }
    try {
      await outbox?.upload();
    } catch (error) {
      log(`Keeping unsent segments for the next start: ${describeError(error)}`);
    }
  }

  log(`Connecting to ${settings.server}...`);
  const sampling = setInterval(() => void recorder.takeSample(), SAMPLE_INTERVAL_MS);
  try {
    while (!stopSignal.aborted) {
      await exchangeWithServer();
      await waitForNextHeartbeat(stopSignal);
    }
    recorder.stop();
    await uploadRemaining();
  } finally {
    clearInterval(sampling);
    recorder.stop();
  }
}

async function waitForNextHeartbeat(stopSignal: AbortSignal) {
  await sleep(HEARTBEAT_INTERVAL_MS, undefined, { signal: stopSignal }).catch(() => undefined);
}

function isTemporary(error: unknown, isFirstContact: boolean) {
  if (error instanceof NotFocuslogError) {
    return !isFirstContact;
  }
  return error instanceof ServerUnreachableError || isRateLimited(error);
}

function isRateLimited(error: unknown) {
  return error instanceof RequestRejectedError && error.status === 429;
}

function describeSession(session: TrackerSession | null) {
  if (!session) {
    return "Waiting for a work block to start.";
  }
  return session.status === "paused" ? "The timer is paused." : "The timer is running, recording.";
}
