"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import type { FocusSession } from "@focuslog/shared";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  addDays,
  focusedMs,
  formatClockTime,
  formatDayLabel,
  formatDuration,
  KIND_LABELS,
  localDayRange,
  startOfLocalDay,
  STATUS_LABELS,
  summarizeDay,
  totalPauseMs,
  type TimeRange,
} from "@/lib/session-time";
import { useSessionsInRange } from "@/lib/sessions-api";
import { useNow } from "@/lib/use-now";
import { cn } from "@/lib/utils";

const TICK_MS = 10_000;

export function DayTimeline() {
  const now = useNow(TICK_MS);
  const [dayOffset, setDayOffset] = useState(0);
  const day = now === null ? null : addDays(startOfLocalDay(new Date(now)), dayOffset);
  const range = day === null ? null : localDayRange(day);
  const isToday = dayOffset === 0;
  const sessionsInRange = useSessionsInRange(range, isToday);

  return (
    <Card className="mx-auto w-full max-w-5xl">
      <CardHeader>
        <CardTitle className="text-xl">{day ? formatDayLabel(day) : "Today"}</CardTitle>
        <CardAction className="flex gap-2">
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Previous day"
            onClick={() => setDayOffset((offset) => offset - 1)}
          >
            <ChevronLeft />
          </Button>
          <Button variant="outline" size="sm" disabled={isToday} onClick={() => setDayOffset(0)}>
            Today
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Next day"
            disabled={isToday}
            onClick={() => setDayOffset((offset) => offset + 1)}
          >
            <ChevronRight />
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        {sessionsInRange.isError ? (
          <p className="text-sm text-destructive">Could not load this day.</p>
        ) : now === null || range === null || !sessionsInRange.data ? (
          <p className="text-muted-foreground">Loading day...</p>
        ) : (
          <DayDetails sessions={sessionsInRange.data.sessions} day={range} now={now} />
        )}
      </CardContent>
    </Card>
  );
}

function DayDetails({
  sessions,
  day,
  now,
}: {
  sessions: FocusSession[];
  day: TimeRange;
  now: number;
}) {
  if (sessions.length === 0) {
    return <p className="text-muted-foreground">No sessions on this day.</p>;
  }

  const summary = summarizeDay(sessions, day, now);

  return (
    <>
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <SummaryItem label="Focused work" value={formatDuration(summary.workMs)} />
        <SummaryItem label="Breaks" value={formatDuration(summary.breakMs)} />
        <SummaryItem label="Pomodoros" value={String(summary.completedPomodoros)} />
        <SummaryItem label="Stopped early" value={String(summary.cancelledBlocks)} />
      </dl>
      <ul className="flex flex-col divide-y divide-border">
        {sessions.map((session) => (
          <SessionRow key={session.id} session={session} day={day} now={now} />
        ))}
      </ul>
    </>
  );
}

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-border p-3">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

function SessionRow({ session, day, now }: { session: FocusSession; day: TimeRange; now: number }) {
  const pausedMs = totalPauseMs(session.pauses, now);
  const end = session.endedAt === null ? "now" : formatClockTime(session.endedAt);

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
      <span
        className={cn(
          "size-3 rounded-full",
          session.kind === "work" ? "bg-primary" : "bg-secondary",
        )}
      />
      <span className="w-28 font-mono text-sm tabular-nums">
        {formatClockTime(session.startedAt)}–{end}
      </span>
      <span className="w-16 font-medium">{KIND_LABELS[session.kind]}</span>
      <span className="text-sm text-muted-foreground">{STATUS_LABELS[session.status]}</span>
      <span className="ml-auto text-sm tabular-nums">
        {formatDuration(focusedMs(session, now, day))}
        {pausedMs > 0 && (
          <span className="text-muted-foreground"> · paused {formatDuration(pausedMs)}</span>
        )}
      </span>
    </li>
  );
}
