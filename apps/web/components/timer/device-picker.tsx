"use client";

import type { Device } from "@focuslog/shared";
import { OnlineDot } from "@/components/devices/online-dot";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { RecordingChoice } from "@/lib/recording-device";

const NO_RECORDING = "none";

type DevicePickerProps = {
  devices: Device[];
  value: RecordingChoice;
  onChange: (deviceId: string | null) => void;
};

export function DevicePicker({ devices, value, onChange }: DevicePickerProps) {
  return (
    <div className="flex flex-col items-center gap-3">
      <Label htmlFor="recording-device" className="font-normal text-muted-foreground">
        Record the next work block on
      </Label>
      <Select
        value={toSelectValue(value)}
        onValueChange={(selected) => onChange(selected === NO_RECORDING ? null : selected)}
      >
        <SelectTrigger id="recording-device" className="w-64 max-w-full">
          <SelectValue placeholder="Choose a device" />
        </SelectTrigger>
        <SelectContent position="popper">
          {devices.map((device) => (
            <SelectItem key={device.id} value={device.id}>
              <OnlineDot isOnline={device.isOnline} />
              <span className="truncate">{device.name}</span>
              <span className="text-muted-foreground">
                {device.isOnline ? "Online" : "Offline"}
              </span>
            </SelectItem>
          ))}
          <SelectItem value={NO_RECORDING}>No recording</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}

// Radix reserves the empty string for "nothing selected", which shows the placeholder.
function toSelectValue(value: RecordingChoice) {
  if (value === undefined) {
    return "";
  }
  return value ?? NO_RECORDING;
}
