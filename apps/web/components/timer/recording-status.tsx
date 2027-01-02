import type { Device, FocusSession } from "@focuslog/shared";

type RecordingStatusProps = {
  session: FocusSession;
  devices: Device[];
};

export function RecordingStatus({ session, devices }: RecordingStatusProps) {
  if (session.kind !== "work" || devices.length === 0) {
    return null;
  }
  const label = describeRecording(session, devices);
  return label && <p className="text-sm text-muted-foreground">{label}</p>;
}

function describeRecording(session: FocusSession, devices: Device[]) {
  if (session.recordingDeviceId === null) {
    return "Not recording";
  }
  const device = devices.find(({ id }) => id === session.recordingDeviceId);
  if (!device) {
    return null;
  }
  if (session.status === "paused") {
    return `Recording paused on ${device.name}`;
  }
  return device.isOnline
    ? `Recording on ${device.name}`
    : `${device.name} is offline, waiting for its tracker`;
}
