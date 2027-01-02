import type { Device } from "@focuslog/shared";
import { describe, expect, it } from "vitest";
import { resolveRecordingDevice } from "./recording-device";

function createDevice(id: string, isOnline: boolean): Device {
  return { id, name: id, platform: null, lastSeenAt: null, isOnline };
}

const laptopOnline = createDevice("laptop", true);
const laptopOffline = createDevice("laptop", false);
const desktopOnline = createDevice("desktop", true);
const desktopOffline = createDevice("desktop", false);

describe("resolveRecordingDevice", () => {
  it("records nowhere without devices", () => {
    expect(resolveRecordingDevice([], undefined, "laptop")).toBeNull();
  });

  it("uses the only device even when it is offline", () => {
    expect(resolveRecordingDevice([laptopOffline], undefined, null)).toBe("laptop");
  });

  it("uses the only device left after No recording was picked", () => {
    expect(resolveRecordingDevice([laptopOnline], null, null)).toBe("laptop");
  });

  it("keeps the picked device over every default", () => {
    expect(resolveRecordingDevice([laptopOnline, desktopOffline], "desktop", "laptop")).toBe(
      "desktop",
    );
  });

  it("keeps No recording over every default", () => {
    expect(resolveRecordingDevice([laptopOnline, desktopOffline], null, "laptop")).toBeNull();
  });

  it("falls back to the default when the picked device was deleted", () => {
    expect(resolveRecordingDevice([laptopOnline, desktopOffline], "deleted", null)).toBe("laptop");
  });

  it("prefers the last device when it is online", () => {
    expect(resolveRecordingDevice([laptopOnline, desktopOnline], undefined, "desktop")).toBe(
      "desktop",
    );
  });

  it("prefers the only online device over an offline last device", () => {
    expect(resolveRecordingDevice([laptopOnline, desktopOffline], undefined, "desktop")).toBe(
      "laptop",
    );
  });

  it("uses the last device when none is online", () => {
    expect(resolveRecordingDevice([laptopOffline, desktopOffline], undefined, "desktop")).toBe(
      "desktop",
    );
  });

  it("leaves the choice open when several devices are online and none was used last", () => {
    expect(resolveRecordingDevice([laptopOnline, desktopOnline], undefined, null)).toBeUndefined();
  });

  it("ignores a deleted last device", () => {
    expect(
      resolveRecordingDevice([laptopOffline, desktopOffline], undefined, "deleted"),
    ).toBeUndefined();
  });
});
