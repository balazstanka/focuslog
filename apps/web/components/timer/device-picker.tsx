"use client";

import type { Device } from "@focuslog/shared";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

type DevicePickerProps = {
  devices: Device[];
  deselectedIds: string[];
  onChange: (deselectedIds: string[]) => void;
};

export function DevicePicker({ devices, deselectedIds, onChange }: DevicePickerProps) {
  const isNoneSelected = devices.every((device) => deselectedIds.includes(device.id));

  function toggleDevice(deviceId: string, isSelected: boolean) {
    const others = deselectedIds.filter((id) => id !== deviceId);
    onChange(isSelected ? others : [...others, deviceId]);
  }

  return (
    <fieldset className="flex flex-col items-center gap-3">
      <legend className="mb-3 w-full text-center text-sm text-muted-foreground">
        Record the next work block on
      </legend>
      <div className="flex flex-wrap justify-center gap-x-6 gap-y-3">
        {devices.map((device) => (
          <div key={device.id} className="flex items-center gap-2">
            <Checkbox
              id={`record-${device.id}`}
              checked={!deselectedIds.includes(device.id)}
              onCheckedChange={(checked) => toggleDevice(device.id, checked === true)}
            />
            <Label htmlFor={`record-${device.id}`}>{device.name}</Label>
          </div>
        ))}
      </div>
      {isNoneSelected && (
        <p className="text-sm text-muted-foreground">With none selected, all devices record.</p>
      )}
    </fieldset>
  );
}
