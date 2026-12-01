"use client";

import type { FocusSession } from "@focuslog/shared";
import {
  addWeeks,
  daysInRange,
  formatDayLabel,
  formatDuration,
  formatWeekdayName,
  localDayRange,
  localMonthRange,
  rangeIncludes,
  startOfLocalWeek,
  summarizeRange,
  type RangeSummary,
} from "@/lib/session-time";
import { cn } from "@/lib/utils";
import { SummaryGrid } from "./summary-grid";

const INTENSITY_CLASSES = [
  "bg-muted/40",
  "bg-primary/15",
  "bg-primary/35",
  "bg-primary/60",
  "bg-primary/90 text-primary-foreground",
];

type CalendarDay = { day: Date; inMonth: boolean; summary: RangeSummary };

export function MonthCalendar({
  sessions,
  month,
  now,
  onSelectDay,
}: {
  sessions: FocusSession[];
  month: Date;
  now: number;
  onSelectDay: (day: Date) => void;
}) {
  const monthRange = localMonthRange(month);
  const calendarDays = buildCalendarDays(sessions, month, now);
  const maxWorkMs = Math.max(0, ...calendarDays.map(({ summary }) => summary.workMs));
  const today = localDayRange(new Date(now));

  return (
    <>
      <SummaryGrid summary={summarizeRange(sessions, monthRange, now)} />
      <div className="grid grid-cols-7 gap-1.5">
        {calendarDays.slice(0, 7).map(({ day }) => (
          <span key={day.getTime()} className="text-center text-sm text-muted-foreground">
            {formatWeekdayName(day)}
          </span>
        ))}
        {calendarDays.map(({ day, inMonth, summary }) => (
          <button
            key={day.getTime()}
            type="button"
            disabled={!inMonth}
            aria-label={`${formatDayLabel(day)}: ${formatDuration(summary.workMs)} focused`}
            onClick={() => onSelectDay(day)}
            className={cn(
              "flex aspect-square flex-col items-start justify-between rounded-md p-2 text-left transition-shadow hover:ring-2 hover:ring-ring sm:aspect-4/3",
              inMonth ? INTENSITY_CLASSES[intensityLevel(summary.workMs, maxWorkMs)] : "invisible",
              rangeIncludes(today, day.getTime()) && "ring-2 ring-primary",
            )}
          >
            <span className="text-sm font-medium tabular-nums">{day.getDate()}</span>
            {summary.workMs > 0 && (
              <span className="hidden flex-col text-xs tabular-nums sm:flex">
                <span className="font-medium">{formatDuration(summary.workMs)}</span>
                <span className="opacity-80">{pomodoroLabel(summary.completedPomodoros)}</span>
              </span>
            )}
          </button>
        ))}
      </div>
    </>
  );
}

function buildCalendarDays(sessions: FocusSession[], month: Date, now: number): CalendarDay[] {
  const monthRange = localMonthRange(month);
  const lastDayOfMonth = new Date(monthRange.to - 1);
  const gridRange = {
    from: startOfLocalWeek(new Date(monthRange.from)).getTime(),
    to: addWeeks(startOfLocalWeek(lastDayOfMonth), 1).getTime(),
  };
  return daysInRange(gridRange).map((day) => ({
    day,
    inMonth: rangeIncludes(monthRange, day.getTime()),
    summary: summarizeRange(sessions, localDayRange(day), now),
  }));
}

function pomodoroLabel(count: number) {
  return count === 1 ? "1 pomodoro" : `${count} pomodoros`;
}

function intensityLevel(workMs: number, maxWorkMs: number) {
  if (workMs === 0 || maxWorkMs === 0) {
    return 0;
  }
  return Math.ceil((workMs / maxWorkMs) * (INTENSITY_CLASSES.length - 1));
}
