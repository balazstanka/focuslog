"use client";

import type { Device } from "@focuslog/shared";
import { DeleteDeviceDialog } from "@/components/devices/delete-device-dialog";
import { RenameDeviceDialog } from "@/components/devices/rename-device-dialog";
import { useDevices } from "@/lib/devices-api";

const PLATFORM_LABELS: Record<string, string> = {
  win32: "Windows",
  darwin: "macOS",
  linux: "Linux",
};

export function DeviceList() {
  const devices = useDevices();

  if (devices.isPending) {
    return <p className="text-muted-foreground">Loading devices...</p>;
  }
  if (!devices.data) {
    return <p className="text-sm text-destructive">Could not load the devices.</p>;
  }
  if (devices.data.devices.length === 0) {
    return (
      <p className="text-muted-foreground">
        No devices yet. Add a device to start tracking your activity.
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-muted-foreground">
        {describeTrackerCount(devices.data.devices.length)}
      </p>
      <ol className="flex flex-col divide-y divide-border">
        {devices.data.devices.map((device, index) => (
          <DeviceRow key={device.id} device={device} position={index + 1} />
        ))}
      </ol>
    </div>
  );
}

function DeviceRow({ device, position }: { device: Device; position: number }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="flex min-w-0 gap-3">
        <span className="text-muted-foreground tabular-nums">{position}.</span>
        <div className="min-w-0">
          <p className="font-medium break-words">{device.name}</p>
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <span
              className={
                device.isOnline
                  ? "size-2 rounded-full bg-primary"
                  : "size-2 rounded-full border border-muted-foreground"
              }
            />
            {describeDevice(device)}
          </p>
        </div>
      </div>
      <div className="flex gap-2">
        <RenameDeviceDialog device={device} />
        <DeleteDeviceDialog device={device} />
      </div>
    </li>
  );
}

function describeTrackerCount(count: number) {
  return count === 1 ? "1 tracker" : `${count} trackers`;
}

function describeDevice(device: Device) {
  if (device.lastSeenAt === null) {
    return "Never connected";
  }
  const state = device.isOnline
    ? "Online"
    : `Last seen ${new Date(device.lastSeenAt).toLocaleString()}`;
  const platform = device.platform && (PLATFORM_LABELS[device.platform] ?? device.platform);
  return platform ? `${platform} · ${state}` : state;
}
