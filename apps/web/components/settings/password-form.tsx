"use client";

import { useActionState } from "react";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

type FormResult = { error: string | null; message: string | null };

export function PasswordForm() {
  const [result, submitPassword, isPending] = useActionState<FormResult | null, FormData>(
    changePassword,
    null,
  );

  async function changePassword(_previous: FormResult | null, formData: FormData) {
    const currentPassword = String(formData.get("currentPassword"));
    const newPassword = String(formData.get("newPassword"));
    if (newPassword !== String(formData.get("confirmPassword"))) {
      return { error: "The new passwords don't match.", message: null };
    }

    const { error } = await authClient.changePassword({
      currentPassword,
      newPassword,
      revokeOtherSessions: true,
    });
    if (error) {
      return { error: error.message ?? "Could not change your password.", message: null };
    }

    return { error: null, message: "Password changed." };
  }

  return (
    <form action={submitPassword} className="flex w-full max-w-md flex-col gap-4">
      <FormField
        label="Current password"
        name="currentPassword"
        type="password"
        autoComplete="current-password"
      />
      <FormField
        label="New password"
        name="newPassword"
        type="password"
        autoComplete="new-password"
      />
      <FormField
        label="Confirm new password"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
      />
      {result?.error && <p className="text-sm text-destructive">{result.error}</p>}
      {result?.message && <p className="text-sm text-muted-foreground">{result.message}</p>}
      <Button type="submit" disabled={isPending} className="self-end">
        Change password
      </Button>
    </form>
  );
}
