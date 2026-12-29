import type { Activity } from "@focuslog/shared";
import { describe, expect, it } from "vitest";
import { groupActivitiesByApp } from "./group-activities";

function createActivity(appName: string, title: string, durationMs: number): Activity {
  return { id: crypto.randomUUID(), appName, title, startedAt: 1000, endedAt: 1000 + durationMs };
}

describe("groupActivitiesByApp", () => {
  it("returns an empty array when there are no activities", () => {
    expect(groupActivitiesByApp([])).toEqual([]);
  });

  it("adds up the time per app and per title", () => {
    const groups = groupActivitiesByApp([
      createActivity("Firefox", "GitHub", 5000),
      createActivity("Firefox", "YouTube", 2000),
      createActivity("Firefox", "GitHub", 3000),
    ]);

    expect(groups).toEqual([
      {
        appName: "Firefox",
        totalMs: 10000,
        titles: [
          { title: "GitHub", totalMs: 8000 },
          { title: "YouTube", totalMs: 2000 },
        ],
      },
    ]);
  });

  it("keeps the same title separate in different apps", () => {
    const groups = groupActivitiesByApp([
      createActivity("Firefox", "GitHub", 5000),
      createActivity("Chrome", "GitHub", 1000),
    ]);

    expect(groups).toEqual([
      { appName: "Firefox", totalMs: 5000, titles: [{ title: "GitHub", totalMs: 5000 }] },
      { appName: "Chrome", totalMs: 1000, titles: [{ title: "GitHub", totalMs: 1000 }] },
    ]);
  });

  it("creates one group per app in order of first use", () => {
    const groups = groupActivitiesByApp([
      createActivity("Firefox", "GitHub", 5000),
      createActivity("Code", "index.ts", 4000),
      createActivity("Firefox", "GitHub", 1000),
    ]);

    expect(groups).toEqual([
      { appName: "Firefox", totalMs: 6000, titles: [{ title: "GitHub", totalMs: 6000 }] },
      { appName: "Code", totalMs: 4000, titles: [{ title: "index.ts", totalMs: 4000 }] },
    ]);
  });
});
