import { useSessionActivities } from "@/lib/sessions-api";
import { formatDuration } from "@/lib/session-time";
import { groupActivitiesByApp } from "@/lib/group-activities";

export function SessionActivities({ sessionId }: { sessionId: string }) {
  const { data, isPending } = useSessionActivities(sessionId);

  if (isPending) {
    return <p className="text-sm text-muted-foreground">Loading activities...</p>;
  }

  if (!data) {
    return <p className="text-sm text-destructive">Could not load the activities.</p>;
  }

  if (data.activities.length === 0) {
    return <p className="text-sm text-muted-foreground">No activity recorded.</p>;
  }

  const groups = groupActivitiesByApp(data.activities);

  return (
    <ul className="flex flex-col gap-3 text-sm">
      {groups.map((group) => (
        <li key={group.appName}>
          <div className="flex justify-between font-medium">
            <span>{group.appName}</span>
            <span className="tabular-nums">{formatDuration(group.totalMs)}</span>
          </div>
          <ul className="text-muted-foreground px-3">
            {group.titles.map((item) => (
              <li key={item.title} className="flex justify-between gap-4">
                <span className="truncate">{item.title}</span>
                <span className="tabular-nums">{formatDuration(item.totalMs)}</span>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}
