export type Interval = { startedAt: number; endedAt: number };

export type Pause = { startedAt: number; endedAt: number | null };

export function findRecordableIntervals(
  activity: Interval,
  sessionWindow: Interval,
  pauses: Pause[],
): Interval[] {
  const trimmed = {
    startedAt: Math.max(activity.startedAt, sessionWindow.startedAt),
    endedAt: Math.min(activity.endedAt, sessionWindow.endedAt),
  };
  return pauses
    .reduce(
      (intervals, pause) => intervals.flatMap((part) => subtractPause(part, pause)),
      [trimmed],
    )
    .filter(hasDuration);
}

function subtractPause(interval: Interval, pause: Pause): Interval[] {
  const pauseEnd = pause.endedAt ?? Infinity;
  if (pause.startedAt >= interval.endedAt || pauseEnd <= interval.startedAt) {
    return [interval];
  }
  return [
    { startedAt: interval.startedAt, endedAt: pause.startedAt },
    { startedAt: pauseEnd, endedAt: interval.endedAt },
  ].filter(hasDuration);
}

function hasDuration(interval: Interval) {
  return interval.endedAt > interval.startedAt;
}
