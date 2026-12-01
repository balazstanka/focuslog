"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { z } from "zod";
import {
  addDays,
  addMonths,
  addWeeks,
  localDayRange,
  localMonthRange,
  localWeekRange,
  startOfLocalDay,
  type TimeRange,
} from "./session-time";

export const TimelineViewSchema = z.enum(["month", "week", "day"]);

export type TimelineView = z.infer<typeof TimelineViewSchema>;

const DEFAULT_VIEW: TimelineView = "month";

const DATE_PARAM_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export function toDateParam(day: Date) {
  const month = String(day.getMonth() + 1).padStart(2, "0");
  const dayOfMonth = String(day.getDate()).padStart(2, "0");
  return `${day.getFullYear()}-${month}-${dayOfMonth}`;
}

// new Date("YYYY-MM-DD") would read the date as UTC midnight, so the parts are taken as a local date.
export function parseDateParam(value: string | null) {
  const match = value === null ? null : DATE_PARAM_PATTERN.exec(value);
  if (!match) {
    return null;
  }
  const [year, month, dayOfMonth] = match.slice(1).map(Number);
  const day = new Date(year, month - 1, dayOfMonth);
  if (day.getMonth() !== month - 1 || day.getDate() !== dayOfMonth) {
    return null;
  }
  return day;
}

export function viewRange(view: TimelineView, day: Date): TimeRange {
  if (view === "month") {
    return localMonthRange(day);
  }
  if (view === "week") {
    return localWeekRange(day);
  }
  return localDayRange(day);
}

export function shiftDay(view: TimelineView, day: Date, steps: number) {
  if (view === "month") {
    return addMonths(day, steps);
  }
  if (view === "week") {
    return addWeeks(day, steps);
  }
  return addDays(day, steps);
}

export function useTimelineSelection(now: number | null) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const parsedView = TimelineViewSchema.safeParse(searchParams.get("view"));
  const view = parsedView.success ? parsedView.data : DEFAULT_VIEW;
  const today = now === null ? null : startOfLocalDay(new Date(now));
  const day = parseDateParam(searchParams.get("date")) ?? today;

  function select(nextView: TimelineView, nextDay: Date) {
    const query = new URLSearchParams({ view: nextView, date: toDateParam(nextDay) });
    router.push(`${pathname}?${query}`, { scroll: false });
  }

  return { view, day, today, select };
}
