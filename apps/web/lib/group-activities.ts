import type { Activity } from "@focuslog/shared";

type ActivityGroup = {
  appName: string;
  totalMs: number;
  titles: string[];
};

export function groupActivitiesByApp(activities: Activity[]) {
  const groups: ActivityGroup[] = [];

  for (const activity of activities) {
    const durationMs = activity.endedAt - activity.startedAt;
    const group = groups.find((group) => group.appName === activity.appName);

    if (!group) {
      groups.push({ appName: activity.appName, totalMs: durationMs, titles: [activity.title] });
      continue;
    }

    group.totalMs += durationMs;
    if (!group.titles.includes(activity.title)) {
      group.titles.push(activity.title);
    }
  }

  return groups;
}
