"use client";

import { useSessionsInRange } from "@/lib/sessions-api";
import { useNow } from "@/lib/use-now";
import { useState } from "react";
import {
  focusedMs,
  formatClockTime,
  formatDayLabel,
  formatDuration,
  KIND_LABELS,
} from "@/lib/session-time";

export default function MonthTimeline() {
  const now = useNow(60_000);
  const [monthOffset, setMonthOffset] = useState(0);
  const range = now === null ? null : monthRange(new Date(now), monthOffset);
  const sessionsInRange = useSessionsInRange(range, monthOffset === 0);

  if (!sessionsInRange.data) {
    return <p className="mx-auto w-full max-w-5xl">Loading...</p>;
  }

  const { sessions } = sessionsInRange.data;
  if (sessions.length === 0) {
    return (
      <p className="mx-auto w-full max-w-5xl text-muted-foreground">No sessions this month.</p>
    );
  }

  return (
    <ul className="mx-auto flex w-full max-w-5xl flex-col divide-y divide-border">
      {sessions.map((session) => (
        <li key={session.id} className="flex gap-4 py-2">
          <span>{formatDayLabel(new Date(session.startedAt))}</span>
          <span>{formatClockTime(session.startedAt)}</span>
          <span>{KIND_LABELS[session.kind]}</span>
          <span className="ml-auto">{formatDuration(focusedMs(session, now))}</span>
        </li>
      ))}
    </ul>
  );
}

function monthRange(date: Date, monthOffset: number) {
  const firstDay = new Date(date.getFullYear(), date.getMonth() + monthOffset, 1);
  const nextMonthFirstDay = new Date(date.getFullYear(), date.getMonth() + monthOffset + 1, 1);

  return { from: firstDay.getTime(), to: nextMonthFirstDay.getTime() };
}
