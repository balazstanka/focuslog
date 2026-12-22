"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { FormField } from "@/components/form-field";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { hasPassword, useLinkedAccounts } from "@/lib/accounts-api";
import { authClient } from "@/lib/auth-client";

const SESSION_EXPIRED_MESSAGE =
  "For your safety, log out and log in again, then delete your account.";

export function DeleteAccountForm() {
  const accounts = useLinkedAccounts();

  if (accounts.isPending) {
    return <p className="text-muted-foreground">Loading...</p>;
  }
  if (!accounts.data) {
    return <p className="text-sm text-destructive">Could not load your account settings.</p>;
  }
  return <DeleteAccountConfirmation requiresPassword={hasPassword(accounts.data)} />;
}

function DeleteAccountConfirmation({ requiresPassword }: { requiresPassword: boolean }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDeleting, startDeleting] = useTransition();

  function askForConfirmation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setIsConfirmOpen(true);
  }

  function deleteAccount() {
    startDeleting(async () => {
      const { error } = await authClient.deleteUser(requiresPassword ? { password } : {});
      if (error) {
        setIsConfirmOpen(false);
        setErrorMessage(readDeleteError(error));
        return;
      }
      router.replace("/login");
      router.refresh();
    });
  }

  return (
    <form onSubmit={askForConfirmation} className="flex w-full max-w-md flex-col gap-4">
      {requiresPassword && (
        <FormField
          label="Password"
          name="deletePassword"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      )}
      {errorMessage && <p className="text-sm text-destructive">{errorMessage}</p>}
      <Button type="submit" variant="destructive" className="self-end">
        Delete account
      </Button>
      <AlertDialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete your account?</AlertDialogTitle>
            <AlertDialogDescription>
              Your account and all your sessions will be deleted permanently.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              disabled={isDeleting}
              onClick={deleteAccount}
            >
              Delete account
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  );
}

function readDeleteError(error: { code?: string; message?: string }) {
  if (error.code === "SESSION_EXPIRED") {
    return SESSION_EXPIRED_MESSAGE;
  }
  return error.message ?? "Could not delete your account.";
}
