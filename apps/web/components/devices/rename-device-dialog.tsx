"use client";

import { useState, type FormEvent } from "react";
import type { Device } from "@focuslog/shared";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useRenameDevice } from "@/lib/devices-api";

export function RenameDeviceDialog({ device }: { device: Device }) {
  const [isOpen, setIsOpen] = useState(false);
  const renameDevice = useRenameDevice();

  function submitName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("newDeviceName"));
    renameDevice.mutate({ deviceId: device.id, name }, { onSuccess: () => setIsOpen(false) });
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          Rename
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={submitName} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>Rename device</DialogTitle>
            <DialogDescription>The tracker keeps its key.</DialogDescription>
          </DialogHeader>
          <FormField
            label="Name"
            name="newDeviceName"
            maxLength={64}
            autoComplete="off"
            defaultValue={device.name}
          />
          {renameDevice.isError && (
            <p className="text-sm text-destructive">{renameDevice.error.message}</p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={renameDevice.isPending}>
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
