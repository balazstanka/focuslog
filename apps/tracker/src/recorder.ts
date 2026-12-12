import { randomUUID } from "node:crypto";
import type { Activity, TrackerSession } from "@focuslog/shared";
import { readActiveWindow, type WindowInfo } from "./active-window";
import type { ServerClock } from "./clock";

// Long segments are cut so that a crash loses little and data arrives while working.
const MAX_SEGMENT_MS = 5 * 60_000;
// A longer gap between samples means the computer was asleep.
const MAX_SAMPLE_GAP_MS = 10_000;

export type Recorder = ReturnType<typeof createRecorder>;

export function createRecorder(
  clock: ServerClock,
  onSegmentClosed: (sessionId: string, segment: Activity) => void,
) {
  let session: TrackerSession | null = null;
  let segment: Activity | null = null;
  let isSampling = false;

  function closeSegment() {
    if (session && segment && segment.endedAt > segment.startedAt) {
      onSegmentClosed(session.id, segment);
    }
    segment = null;
  }

  function isRecording(now: number) {
    return session?.status === "running" && now < session.plannedEndAt;
  }

  function recordWindow(window: WindowInfo, now: number) {
    if (segment && now - segment.endedAt > MAX_SAMPLE_GAP_MS) {
      closeSegment();
    }
    if (segment) {
      segment.endedAt = Math.max(segment.endedAt, now);
      if (isSameWindow(segment, window) && now - segment.startedAt < MAX_SEGMENT_MS) {
        return;
      }
      closeSegment();
    }
    segment = { id: randomUUID(), startedAt: now, endedAt: now, ...window };
  }

  async function sample() {
    const window = isRecording(clock.now()) ? await readActiveWindow() : null;
    // The session can change while the window is being read.
    const now = clock.now();
    if (!window || !isRecording(now)) {
      closeSegment();
      return;
    }
    recordWindow(window, now);
  }

  return {
    setSession(next: TrackerSession | null) {
      if (next?.status !== "running" || next.id !== session?.id) {
        closeSegment();
      }
      session = next;
    },
    async takeSample() {
      if (isSampling) {
        return;
      }
      isSampling = true;
      try {
        await sample();
      } finally {
        isSampling = false;
      }
    },
    stop() {
      closeSegment();
      session = null;
    },
  };
}

function isSameWindow(segment: Activity, window: WindowInfo) {
  return segment.appName === window.appName && segment.title === window.title;
}
