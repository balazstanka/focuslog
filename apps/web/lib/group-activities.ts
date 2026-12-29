import type { Activity } from "@focuslog/shared";

type ActivityGroup = {
  appName: string;
  totalMs: number;
  titles: TitleGroup[];
};

type TitleGroup = {
  title: string;
  totalMs: number;
};

export function groupActivitiesByApp(activities: Activity[]) {
  const groups: ActivityGroup[] = [];

  for (const activity of activities) {
    const durationMs = activity.endedAt - activity.startedAt;
    const group = groups.find((group) => group.appName === activity.appName);

    if (!group) {
      groups.push({
        appName: activity.appName,
        totalMs: durationMs,
        titles: [{ title: activity.title, totalMs: durationMs }],
      });
      continue;
    }

    group.totalMs += durationMs;

    const titleGroup = group.titles.find((item) => item.title === activity.title);

    if (!titleGroup) {
      group.titles.push({ title: activity.title, totalMs: durationMs });
      continue;
    }

    titleGroup.totalMs += durationMs;
  }

  return groups;
}
