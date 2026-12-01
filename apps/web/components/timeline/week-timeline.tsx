"use client";

import type { FocusSession } from "@focuslog/shared";
import {
  activeIntervals,
  daysInRange,
  formatClockTime,
  formatDuration,
  formatShortDayLabel,
  KIND_LABELS,
  localDayRange,
  rangeIncludes,
  sessionsInRange,
  STATUS_LABELS,
  summarizeRange,
  type TimeRange,
} from "@/lib/session-time";
import { cn } from "@/lib/utils";
import { SummaryGrid } from "./summary-grid";

const HOUR_MS = 60 * 60_000;
const DEFAULT_HOURS = { from: 8, to: 18 };
const MAX_AXIS_LABELS = 7;

type HourWindow = { from: number; to: number };

type DayBlock = { key: string; session: FocusSession; interval: TimeRange };

type WeekDay = { day: Date; range: TimeRange; blocks: DayBlock[]; workMs: number };

export function WeekTimeline({
  sessions,
  week,
  now,
  onSelectDay,
}: {
  sessions: FocusSession[];
  week: TimeRange;
  now: number;
  onSelectDay: (day: Date) => void;
}) {
  const weekDays = buildWeekDays(sessions, week, now);
  const hours = visibleHours(weekDays);

  return (
    <>
      <SummaryGrid summary={summarizeRange(sessions, week, now)} />
      <ul className="flex flex-col gap-2">
        {weekDays.map((weekDay) => (
          <li
            key={weekDay.range.from}
            className="grid grid-cols-[5rem_1fr_5.5rem] items-center gap-3"
          >
            <button
              type="button"
              onClick={() => onSelectDay(weekDay.day)}
              className={cn(
                "rounded-md px-1 py-0.5 text-left text-sm hover:bg-accent",
                rangeIncludes(weekDay.range, now) && "font-semibold text-primary",
              )}
            >
              {formatShortDayLabel(weekDay.day)}
            </button>
            <div className="relative h-7 overflow-hidden rounded-md bg-muted">
              {weekDay.blocks.map((block) => (
                <span
                  key={block.key}
                  title={blockTitle(block)}
                  className={cn(
                    "absolute inset-y-0.5 min-w-0.5 rounded-sm",
                    block.session.kind === "work" ? "bg-primary" : "bg-secondary",
                  )}
                  style={blockPosition(block.interval, weekDay.range, hours)}
                />
              ))}
            </div>
            <span className="text-right text-sm tabular-nums">
              {weekDay.workMs > 0 ? formatDuration(weekDay.workMs) : "–"}
            </span>
          </li>
        ))}
      </ul>
      <HourAxis hours={hours} />
    </>
  );
}

function HourAxis({ hours }: { hours: HourWindow }) {
  const step = Math.ceil((hours.to - hours.from) / (MAX_AXIS_LABELS - 1));
  const labels: number[] = [];
  for (let hour = hours.from; hour <= hours.to; hour += step) {
    labels.push(hour);
  }

  return (
    <div className="grid grid-cols-[5rem_1fr_5.5rem] gap-3">
      <div className="relative col-start-2 h-4 text-xs text-muted-foreground">
        {labels.map((hour) => (
          <span
            key={hour}
            className="absolute -translate-x-1/2 tabular-nums"
            style={{ left: `${((hour - hours.from) / (hours.to - hours.from)) * 100}%` }}
          >
            {formatClockTime(new Date(2000, 0, 1, hour).getTime())}
          </span>
        ))}
      </div>
    </div>
  );
}

function buildWeekDays(sessions: FocusSession[], week: TimeRange, now: number): WeekDay[] {
  return daysInRange(week).map((day) => {
    const range = localDayRange(day);
    const blocks = sessionsInRange(sessions, range, now).flatMap((session) =>
      activeIntervals(session, now, range).map((interval) => ({
        key: `${session.id}-${interval.from}`,
        session,
        interval,
      })),
    );
    return { day, range, blocks, workMs: summarizeRange(sessions, range, now).workMs };
  });
}

// Fits the axis to the hours the week was active in, so short blocks stay wide enough to see.
function visibleHours(weekDays: WeekDay[]): HourWindow {
  const offsets = weekDays.flatMap(({ range, blocks }) =>
    blocks.flatMap(({ interval }) => [interval.from - range.from, interval.to - range.from]),
  );
  if (offsets.length === 0) {
    return DEFAULT_HOURS;
  }
  const from = Math.floor(Math.min(...offsets) / HOUR_MS);
  const to = Math.ceil(Math.max(...offsets) / HOUR_MS);
  return { from, to: Math.max(to, from + 1) };
}

function blockPosition(interval: TimeRange, day: TimeRange, hours: HourWindow) {
  const windowFrom = day.from + hours.from * HOUR_MS;
  const windowMs = (hours.to - hours.from) * HOUR_MS;
  return {
    left: `${((interval.from - windowFrom) / windowMs) * 100}%`,
    width: `${((interval.to - interval.from) / windowMs) * 100}%`,
  };
}

function blockTitle({ session, interval }: DayBlock) {
  const time = `${formatClockTime(interval.from)}–${formatClockTime(interval.to)}`;
  return `${KIND_LABELS[session.kind]} · ${time} · ${STATUS_LABELS[session.status]}`;
}
