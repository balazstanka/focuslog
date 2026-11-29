"use client";

import { useState, type FormEvent } from "react";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { isValidMinutes, saveTimerSettings, type TimerSettings } from "@/lib/timer-settings";

export function TimerSettingsForm({ settings }: { settings: TimerSettings }) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function submitSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const workMinutes = Number(formData.get("workMinutes"));
    const breakMinutes = Number(formData.get("breakMinutes"));
    if (!isValidMinutes(workMinutes) || !isValidMinutes(breakMinutes)) {
      setErrorMessage("Use whole minutes between 1 and 240.");
      return;
    }
    setErrorMessage(null);
    saveTimerSettings({ workMinutes, breakMinutes });
  }

  // The key remounts the form when stored settings load after hydration, so the inputs show
  // them instead of the defaults.
  return (
    <form
      key={`${settings.workMinutes}-${settings.breakMinutes}`}
      onSubmit={submitSettings}
      className="flex w-full max-w-md flex-col gap-3 border-t border-border pt-6"
    >
      <div className="grid grid-cols-2 gap-4">
        <FormField
          label="Work (min)"
          name="workMinutes"
          type="number"
          min={1}
          max={240}
          defaultValue={settings.workMinutes}
        />
        <FormField
          label="Break (min)"
          name="breakMinutes"
          type="number"
          min={1}
          max={240}
          defaultValue={settings.breakMinutes}
        />
      </div>
      {errorMessage && <p className="text-sm text-destructive">{errorMessage}</p>}
      <Button type="submit" variant="outline" size="sm" className="self-end">
        Save durations
      </Button>
    </form>
  );
}
