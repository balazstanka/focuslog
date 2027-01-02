import type { SessionRow } from "../sessions/session-store";

export function isRecordedOnDevice(session: SessionRow, deviceId: string) {
  return session.kind === "work" && session.recordingDeviceId === deviceId;
}
