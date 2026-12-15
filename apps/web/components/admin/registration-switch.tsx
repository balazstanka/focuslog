"use client";

import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useRegistration, useUpdateRegistration } from "@/lib/admin-api";

export function RegistrationSwitch() {
  const registration = useRegistration();
  const updateRegistration = useUpdateRegistration();

  if (registration.isPending) {
    return <p className="text-muted-foreground">Loading registration...</p>;
  }
  if (!registration.data) {
    return <p className="text-sm text-destructive">Could not load the registration setting.</p>;
  }
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <Switch
          id="registration"
          checked={registration.data.isOpen}
          disabled={updateRegistration.isPending}
          onCheckedChange={(isOpen) => updateRegistration.mutate({ isOpen })}
        />
        <Label htmlFor="registration">Allow new users to sign up</Label>
      </div>
      {updateRegistration.isError && (
        <p className="text-sm text-destructive">{updateRegistration.error.message}</p>
      )}
    </div>
  );
}
