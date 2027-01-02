"use client";

import { useEffect, useRef, useState } from "react";
import type { FocusSession, SessionKind } from "@focuslog/shared";
import { DevicePicker } from "@/components/timer/device-picker";
import { RecordingStatus } from "@/components/timer/recording-status";
import { TimerControls } from "@/components/timer/timer-controls";
import { TimerSettingsForm } from "@/components/timer/timer-settings-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useDevices } from "@/lib/devices-api";
import { notifyBlockEnded, requestNotificationPermission } from "@/lib/notify";
import {
  resolveRecordingDevice,
  saveLastDeviceId,
  useLastDeviceId,
  type RecordingChoice,
} from "@/lib/recording-device";
import {
  formatCountdown,
  KIND_LABELS,
  localDayRange,
  plannedDurationMs,
  remainingMs,
} from "@/lib/session-time";
import {
  useCurrentSession,
  useRefreshSessions,
  useSessionAction,
  useSessionsInRange,
} from "@/lib/sessions-api";
import { useTimerSettings, type TimerSettings } from "@/lib/timer-settings";
import { useNow } from "@/lib/use-now";

const TICK_MS = 500;

export function TimerCard() {
  const now = useNow(TICK_MS);
  const settings = useTimerSettings();
  const currentSession = useCurrentSession();
  const sessionAction = useSessionAction();
  const deviceList = useDevices();
  const devices = deviceList.data?.devices ?? [];
  const lastDeviceId = useLastDeviceId();
  const [pickedDeviceId, setPickedDeviceId] = useState<RecordingChoice>();
  const recordingDeviceId = resolveRecordingDevice(devices, pickedDeviceId, lastDeviceId);
  // Without data, every poll resets the query to pending; isFetched stays true after the first try.
  const canStartWork = deviceList.isFetched && recordingDeviceId !== undefined;
  const hasNoDeviceList = deviceList.isFetched && deviceList.data === undefined;
  const today = now === null ? null : localDayRange(new Date(now));
  const todaySessions = useSessionsInRange(today, true);

  const session = currentSession.data?.session ?? null;
  const remaining = session && now !== null ? remainingMs(session, now) : null;
  const lastToday = todaySessions.data?.sessions.at(-1);
  const breakIsNext = !session && lastToday?.kind === "work" && lastToday.status === "finished";

  useBlockEndNotification(session, remaining);
  useCountdownTitle(session, remaining);

  function pickDevice(deviceId: string | null) {
    setPickedDeviceId(deviceId);
    if (deviceId !== null) {
      saveLastDeviceId(deviceId);
    }
  }

  function startBlock(kind: SessionKind) {
    const deviceId = kind === "work" ? recordingDeviceId : null;
    if (deviceId === undefined) {
      return;
    }
    void requestNotificationPermission();
    const minutes = kind === "work" ? settings.workMinutes : settings.breakMinutes;
    sessionAction.mutate({
      type: "start",
      request: { kind, durationMs: minutes * 60_000, deviceId },
    });
  }

  function changeSession(type: "pause" | "resume" | "stop") {
    if (session) {
      sessionAction.mutate({ type, sessionId: session.id });
    }
  }

  return (
    <Card className="mx-auto w-full max-w-5xl">
      <CardHeader>
        <CardTitle className="text-xl">{describeTitle(session, breakIsNext)}</CardTitle>
        <CardDescription>{describeState(session, settings)}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-6">
        {currentSession.isPending ? (
          <p className="text-muted-foreground">Loading timer...</p>
        ) : currentSession.isError ? (
          <p className="text-sm text-destructive">Could not load the timer.</p>
        ) : (
          <>
            <p className="font-mono text-7xl tabular-nums">
              {formatCountdown(remaining ?? idleDurationMs(settings, breakIsNext))}
            </p>
            {session && remaining !== null && (
              <ProgressBar kind={session.kind} fraction={elapsedFraction(session, remaining)} />
            )}
            <TimerControls
              session={session}
              breakIsNext={breakIsNext}
              settings={settings}
              isBusy={sessionAction.isPending}
              canStartWork={canStartWork}
              onStart={startBlock}
              onChange={changeSession}
            />
            {session && <RecordingStatus session={session} devices={devices} />}
            {!session && devices.length > 1 && (
              <DevicePicker devices={devices} value={recordingDeviceId} onChange={pickDevice} />
            )}
            {!session && hasNoDeviceList && (
              <p className="text-sm text-destructive">
                Could not load your devices. A work block started now won&apos;t be recorded.
              </p>
            )}
            {sessionAction.isError && (
              <p className="text-sm text-destructive">{sessionAction.error.message}</p>
            )}
          </>
        )}
        <TimerSettingsForm settings={settings} />
      </CardContent>
    </Card>
  );
}

function ProgressBar({ kind, fraction }: { kind: SessionKind; fraction: number }) {
  return (
    <div className="h-2 w-full max-w-md overflow-hidden rounded-full bg-muted">
      <div
        className={kind === "work" ? "h-full bg-primary" : "h-full bg-secondary"}
        style={{ width: `${Math.round(fraction * 100)}%` }}
      />
    </div>
  );
}

function useBlockEndNotification(session: FocusSession | null, remaining: number | null) {
  const refreshSessions = useRefreshSessions();
  const watchedSessionId = useRef<string | null>(null);
  const notifiedSessionId = useRef<string | null>(null);

  useEffect(() => {
    if (!session || session.status !== "running" || remaining === null) {
      return;
    }
    if (remaining > 0) {
      watchedSessionId.current = session.id;
      return;
    }
    // Only a tab that saw the block running announces its end, not one opened afterwards.
    if (watchedSessionId.current !== session.id || notifiedSessionId.current === session.id) {
      return;
    }
    notifiedSessionId.current = session.id;
    notifyBlockEnded(session.kind);
    void refreshSessions();
  }, [session, remaining, refreshSessions]);
}

function useCountdownTitle(session: FocusSession | null, remaining: number | null) {
  useEffect(() => {
    if (!session || remaining === null) {
      return;
    }
    const previousTitle = document.title;
    document.title = `${formatCountdown(remaining)} · ${KIND_LABELS[session.kind]} – Focuslog`;
    return () => {
      document.title = previousTitle;
    };
  }, [session, remaining]);
}

function describeTitle(session: FocusSession | null, breakIsNext: boolean) {
  if (session) {
    return KIND_LABELS[session.kind];
  }
  return breakIsNext ? "Work block done" : "Ready to focus";
}

function describeState(session: FocusSession | null, settings: TimerSettings) {
  if (!session) {
    return `Work ${settings.workMinutes} min, break ${settings.breakMinutes} min`;
  }
  return session.status === "paused" ? "Paused" : "Running";
}

function idleDurationMs(settings: TimerSettings, breakIsNext: boolean) {
  return (breakIsNext ? settings.breakMinutes : settings.workMinutes) * 60_000;
}

function elapsedFraction(session: FocusSession, remaining: number) {
  const duration = plannedDurationMs(session);
  if (duration <= 0) {
    return 1;
  }
  return Math.min(1, Math.max(0, 1 - remaining / duration));
}
