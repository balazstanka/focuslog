"use client";

import { useState, type FormEvent } from "react";
import { CopyableText } from "@/components/devices/copyable-text";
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
import { useCreateDevice } from "@/lib/devices-api";

export function AddDeviceDialog() {
  const [isOpen, setIsOpen] = useState(false);
  const createDevice = useCreateDevice();

  function changeOpen(nextIsOpen: boolean) {
    setIsOpen(nextIsOpen);
    if (nextIsOpen) {
      createDevice.reset();
    }
  }

  function submitName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("deviceName"));
    createDevice.mutate({ name });
  }

  return (
    <Dialog open={isOpen} onOpenChange={changeOpen}>
      <DialogTrigger asChild>
        <Button type="button">Add device</Button>
      </DialogTrigger>
      <DialogContent onInteractOutside={(event) => event.preventDefault()}>
        {createDevice.data ? (
          <NewDeviceKey
            deviceName={createDevice.data.device.name}
            apiKey={createDevice.data.apiKey}
            onDone={() => changeOpen(false)}
          />
        ) : (
          <form onSubmit={submitName} className="flex flex-col gap-4">
            <DialogHeader>
              <DialogTitle>Add device</DialogTitle>
              <DialogDescription>
                Name the computer. You get an API key for its tracker.
              </DialogDescription>
            </DialogHeader>
            <FormField label="Name" name="deviceName" maxLength={64} autoComplete="off" />
            {createDevice.isError && (
              <p className="text-sm text-destructive">{createDevice.error.message}</p>
            )}
            <DialogFooter>
              <Button type="submit" disabled={createDevice.isPending}>
                Create key
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

type NewDeviceKeyProps = { deviceName: string; apiKey: string; onDone: () => void };

function NewDeviceKey({ deviceName, apiKey, onDone }: NewDeviceKeyProps) {
  const command = `pnpm tracker -s ${window.location.origin} -k ${apiKey}`;

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <DialogHeader>
        <DialogTitle>Key for {deviceName}</DialogTitle>
        <DialogDescription>
          Copy it now: it is shown only once. The tracker remembers it after the first successful
          connection.
        </DialogDescription>
      </DialogHeader>
      <CopyableText label="API key" text={apiKey} />
      <CopyableText label="Start the tracker on that computer" text={command} />
      <DialogFooter>
        <Button type="button" onClick={onDone}>
          Done
        </Button>
      </DialogFooter>
    </div>
  );
}
