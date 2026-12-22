"use client";

import { useState, type FormEvent } from "react";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { useSetPassword } from "@/lib/accounts-api";

const MIN_PASSWORD_LENGTH = 8;

export function SetPasswordForm() {
  const setPassword = useSetPassword();
  const [mismatchError, setMismatchError] = useState<string | null>(null);

  function submitPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const newPassword = String(formData.get("newPassword"));
    if (newPassword !== String(formData.get("confirmPassword"))) {
      setMismatchError("The passwords don't match.");
      return;
    }
    setMismatchError(null);
    setPassword.mutate({ newPassword });
  }

  const errorMessage = mismatchError ?? setPassword.error?.message;

  return (
    <form onSubmit={submitPassword} className="flex w-full max-w-md flex-col gap-4">
      <FormField
        label="New password"
        name="newPassword"
        type="password"
        autoComplete="new-password"
        minLength={MIN_PASSWORD_LENGTH}
      />
      <FormField
        label="Confirm new password"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        minLength={MIN_PASSWORD_LENGTH}
      />
      {errorMessage && <p className="text-sm text-destructive">{errorMessage}</p>}
      <Button type="submit" disabled={setPassword.isPending} className="self-end">
        Set password
      </Button>
    </form>
  );
}
