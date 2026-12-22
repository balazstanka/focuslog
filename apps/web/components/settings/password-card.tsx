"use client";

import { PasswordForm } from "@/components/settings/password-form";
import { SetPasswordForm } from "@/components/settings/set-password-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { hasPassword, useLinkedAccounts } from "@/lib/accounts-api";

export function PasswordCard() {
  const accounts = useLinkedAccounts();

  return (
    <Card className="mx-auto w-full max-w-5xl">
      <CardHeader>
        <CardTitle className="text-xl">Password</CardTitle>
        {accounts.data && (
          <CardDescription>
            {hasPassword(accounts.data)
              ? "Changing it logs you out on every other device."
              : "Set a password to also log in with your email."}
          </CardDescription>
        )}
      </CardHeader>
      <CardContent>
        <PasswordCardContent />
      </CardContent>
    </Card>
  );
}

function PasswordCardContent() {
  const accounts = useLinkedAccounts();

  if (accounts.isPending) {
    return <p className="text-muted-foreground">Loading...</p>;
  }
  if (!accounts.data) {
    return <p className="text-sm text-destructive">Could not load your password settings.</p>;
  }
  return hasPassword(accounts.data) ? <PasswordForm /> : <SetPasswordForm />;
}
