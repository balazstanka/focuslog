"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  formatDayLabel,
  formatMonthLabel,
  formatWeekLabel,
  rangeIncludes,
  type TimeRange,
} from "@/lib/session-time";
import { useSessionsInRange } from "@/lib/sessions-api";
import {
  shiftDay,
  TimelineViewSchema,
  useTimelineSelection,
  viewRange,
  type TimelineView as View,
} from "@/lib/timeline-view";
import { useNow } from "@/lib/use-now";
import { DayDetails } from "./day-timeline";
import { MonthCalendar } from "./month-calendar";
import { WeekTimeline } from "./week-timeline";

const TICK_MS = 10_000;

const VIEW_LABELS: Record<View, string> = { month: "Month", week: "Week", day: "Day" };

export function TimelineView() {
  const now = useNow(TICK_MS);
  const { view, day, today, select } = useTimelineSelection(now);
  const range = day === null ? null : viewRange(view, day);
  const includesNow = now !== null && range !== null && rangeIncludes(range, now);
  const sessionsInRange = useSessionsInRange(range, includesNow);

  function selectView(value: string) {
    const nextView = TimelineViewSchema.safeParse(value);
    if (nextView.success && day !== null) {
      select(nextView.data, day);
    }
  }

  function selectDay(nextDay: Date) {
    select("day", nextDay);
  }

  return (
    <Card className="mx-auto w-full max-w-5xl">
      <CardHeader className="gap-4">
        <CardTitle className="text-xl">
          {day === null || range === null ? "Timeline" : periodLabel(view, day, range)}
        </CardTitle>
        <CardAction className="flex gap-2">
          <Button
            variant="outline"
            size="icon-sm"
            aria-label={`Previous ${view}`}
            disabled={day === null}
            onClick={() => day && select(view, shiftDay(view, day, -1))}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={today === null || includesNow}
            onClick={() => today && select(view, today)}
          >
            Today
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label={`Next ${view}`}
            disabled={day === null || includesNow}
            onClick={() => day && select(view, shiftDay(view, day, 1))}
          >
            <ChevronRight />
          </Button>
        </CardAction>
        <Tabs value={view} onValueChange={selectView}>
          <TabsList>
            {TimelineViewSchema.options.map((option) => (
              <TabsTrigger key={option} value={option}>
                {VIEW_LABELS[option]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        {sessionsInRange.isError ? (
          <p className="text-sm text-destructive">Could not load this {view}.</p>
        ) : now === null || day === null || range === null || !sessionsInRange.data ? (
          <p className="text-muted-foreground">Loading...</p>
        ) : view === "month" ? (
          <MonthCalendar
            sessions={sessionsInRange.data.sessions}
            month={day}
            now={now}
            onSelectDay={selectDay}
          />
        ) : view === "week" ? (
          <WeekTimeline
            sessions={sessionsInRange.data.sessions}
            week={range}
            now={now}
            onSelectDay={selectDay}
          />
        ) : (
          <DayDetails sessions={sessionsInRange.data.sessions} day={range} now={now} />
        )}
      </CardContent>
    </Card>
  );
}

function periodLabel(view: View, day: Date, range: TimeRange) {
  if (view === "month") {
    return formatMonthLabel(day);
  }
  if (view === "week") {
    return formatWeekLabel(range);
  }
  return formatDayLabel(day);
}
