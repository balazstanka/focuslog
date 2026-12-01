import type {
  FocusSession,
  SessionKind,
  SessionPause,
  SessionRangeQuery,
  SessionStatus,
} from "@focuslog/shared";

export type TimeRange = SessionRangeQuery;

export const KIND_LABELS: Record<SessionKind, string> = { work: "Work", break: "Break" };

export const STATUS_LABELS: Record<SessionStatus, string> = {
  running: "Running",
  paused: "Paused",
  finished: "Finished",
  cancelled: "Stopped early",
};

export type RangeSummary = {
  workMs: number;
  breakMs: number;
  completedPomodoros: number;
  cancelledBlocks: number;
};

export function localDayRange(day: Date): TimeRange {
  const start = new Date(day.getFullYear(), day.getMonth(), day.getDate());
  const nextDay = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1);
  return { from: start.getTime(), to: nextDay.getTime() };
}

export function startOfLocalDay(day: Date) {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate());
}

export function addDays(day: Date, days: number) {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate() + days);
}

export function addWeeks(day: Date, weeks: number) {
  return addDays(day, weeks * 7);
}

// Clamps the day of the month, so Jan 31 plus one month is Feb 28 instead of rolling over into March.
export function addMonths(day: Date, months: number) {
  const lastDayOfTargetMonth = new Date(
    day.getFullYear(),
    day.getMonth() + months + 1,
    0,
  ).getDate();
  return new Date(
    day.getFullYear(),
    day.getMonth() + months,
    Math.min(day.getDate(), lastDayOfTargetMonth),
  );
}

export function startOfLocalWeek(day: Date) {
  const daysSinceMonday = (day.getDay() + 6) % 7;
  return addDays(startOfLocalDay(day), -daysSinceMonday);
}

export function startOfLocalMonth(day: Date) {
  return new Date(day.getFullYear(), day.getMonth(), 1);
}

export function localWeekRange(day: Date): TimeRange {
  const start = startOfLocalWeek(day);
  return { from: start.getTime(), to: addWeeks(start, 1).getTime() };
}

export function localMonthRange(day: Date): TimeRange {
  const start = startOfLocalMonth(day);
  return { from: start.getTime(), to: addMonths(start, 1).getTime() };
}

export function daysInRange(range: TimeRange) {
  const days: Date[] = [];
  for (let day = new Date(range.from); day.getTime() < range.to; day = addDays(day, 1)) {
    days.push(day);
  }
  return days;
}

export function rangeIncludes(range: TimeRange, epochMs: number) {
  return range.from <= epochMs && epochMs < range.to;
}

export function findOpenPause(session: FocusSession) {
  return session.pauses.find((pause) => pause.endedAt === null);
}

export function remainingMs(session: FocusSession, now: number) {
  const openPause = findOpenPause(session);
  const reference = openPause ? openPause.startedAt : now;
  return Math.max(0, session.plannedEndAt - reference);
}

// Resume moves plannedEndAt by each closed pause, so subtracting them gives the length the session was started with.
export function plannedDurationMs(session: FocusSession) {
  const closedPauseMs = session.pauses.reduce(
    (sum, pause) => sum + (pause.endedAt === null ? 0 : pause.endedAt - pause.startedAt),
    0,
  );
  return session.plannedEndAt - session.startedAt - closedPauseMs;
}

function sessionEnd(session: FocusSession, now: number) {
  return session.endedAt ?? now;
}

export function sessionsInRange(sessions: FocusSession[], range: TimeRange, now: number) {
  return sessions.filter(
    (session) => session.startedAt < range.to && sessionEnd(session, now) > range.from,
  );
}

export function focusedMs(session: FocusSession, now: number, clip?: TimeRange) {
  const from = Math.max(session.startedAt, clip?.from ?? -Infinity);
  const to = Math.min(sessionEnd(session, now), clip?.to ?? Infinity);
  if (to <= from) {
    return 0;
  }
  const pausedMs = session.pauses.reduce((sum, pause) => {
    const pauseFrom = Math.max(pause.startedAt, from);
    const pauseTo = Math.min(pause.endedAt ?? now, to);
    return sum + Math.max(0, pauseTo - pauseFrom);
  }, 0);
  return to - from - pausedMs;
}

export function activeIntervals(session: FocusSession, now: number, clip: TimeRange) {
  const end = Math.min(sessionEnd(session, now), clip.to);
  const intervals: TimeRange[] = [];
  let cursor = Math.max(session.startedAt, clip.from);
  for (const pause of session.pauses) {
    const pauseFrom = Math.max(pause.startedAt, cursor);
    const pauseTo = Math.min(pause.endedAt ?? now, end);
    if (pauseTo <= pauseFrom) {
      continue;
    }
    intervals.push({ from: cursor, to: pauseFrom });
    cursor = pauseTo;
  }
  intervals.push({ from: cursor, to: end });
  return intervals.filter((interval) => interval.to > interval.from);
}

export function totalPauseMs(pauses: SessionPause[], now: number) {
  return pauses.reduce((sum, pause) => sum + ((pause.endedAt ?? now) - pause.startedAt), 0);
}

export function summarizeRange(
  sessions: FocusSession[],
  range: TimeRange,
  now: number,
): RangeSummary {
  return sessionsInRange(sessions, range, now).reduce<RangeSummary>(
    (summary, session) => {
      const focused = focusedMs(session, now, range);
      if (session.kind === "break") {
        return { ...summary, breakMs: summary.breakMs + focused };
      }
      const startedInRange = rangeIncludes(range, session.startedAt);
      return {
        ...summary,
        workMs: summary.workMs + focused,
        completedPomodoros:
          summary.completedPomodoros + (startedInRange && session.status === "finished" ? 1 : 0),
        cancelledBlocks:
          summary.cancelledBlocks + (startedInRange && session.status === "cancelled" ? 1 : 0),
      };
    },
    { workMs: 0, breakMs: 0, completedPomodoros: 0, cancelledBlocks: 0 },
  );
}

export function formatCountdown(ms: number) {
  const totalSeconds = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function formatDuration(ms: number) {
  if (ms > 0 && ms < 30_000) {
    return "< 1 min";
  }
  const totalMinutes = Math.round(ms / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) {
    return `${minutes} min`;
  }
  return `${hours} h ${minutes} min`;
}

export function formatClockTime(epochMs: number) {
  return new Date(epochMs).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function formatDayLabel(day: Date) {
  return day.toLocaleDateString([], {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function formatShortDayLabel(day: Date) {
  return day.toLocaleDateString([], { weekday: "short", day: "numeric" });
}

export function formatWeekdayName(day: Date) {
  return day.toLocaleDateString([], { weekday: "short" });
}

export function formatMonthLabel(day: Date) {
  return day.toLocaleDateString([], { year: "numeric", month: "long" });
}

export function formatWeekLabel(week: TimeRange) {
  const lastDay = addDays(new Date(week.to), -1);
  return new Intl.DateTimeFormat([], {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).formatRange(new Date(week.from), lastDay);
}
