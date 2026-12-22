"use client";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { hasPassword, useLinkedAccounts, useUnlinkAccount } from "@/lib/accounts-api";

export function GithubConnection() {
  const accounts = useLinkedAccounts();
  const unlink = useUnlinkAccount();

  if (accounts.isPending) {
    return <p className="text-muted-foreground">Loading...</p>;
  }
  if (!accounts.data) {
    return <p className="text-sm text-destructive">Could not load your linked accounts.</p>;
  }

  const githubAccount = accounts.data.find((account) => account.providerId === "github");
  if (!githubAccount) {
    return (
      <Button type="button" variant="outline" onClick={connectGithub} className="self-start">
        Connect GitHub
      </Button>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm">Your GitHub account is connected.</p>
      {hasPassword(accounts.data) ? (
        <Button
          type="button"
          variant="outline"
          disabled={unlink.isPending}
          onClick={() => unlink.mutate(githubAccount.id)}
          className="self-start"
        >
          Disconnect
        </Button>
      ) : (
        <p className="text-sm text-muted-foreground">
          Set a password before you disconnect GitHub, so you can still log in.
        </p>
      )}
      {unlink.error && <p className="text-sm text-destructive">{unlink.error.message}</p>}
    </div>
  );
}

async function connectGithub() {
  await authClient.linkSocial({
    provider: "github",
    callbackURL: "/settings",
    errorCallbackURL: "/settings",
  });
}
