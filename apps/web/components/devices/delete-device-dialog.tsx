"use client";

import { useState } from "react";
import type { Device } from "@focuslog/shared";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useDeleteDevice } from "@/lib/devices-api";

export function DeleteDeviceDialog({ device }: { device: Device }) {
  const [isOpen, setIsOpen] = useState(false);
  const deleteDevice = useDeleteDevice();

  function confirmDelete() {
    deleteDevice.mutate(device.id, { onSuccess: () => setIsOpen(false) });
  }

  return (
    <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="destructive" size="sm">
          Delete
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {device.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            Its key stops working and its tracker stops. The activity it already recorded is kept.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {deleteDevice.isError && (
          <p className="text-sm text-destructive">{deleteDevice.error.message}</p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleteDevice.isPending}>Cancel</AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            disabled={deleteDevice.isPending}
            onClick={confirmDelete}
          >
            Delete device
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
