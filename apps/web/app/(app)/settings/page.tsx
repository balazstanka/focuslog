import { Suspense } from "react";
import { DeleteAccountForm } from "@/components/settings/delete-account-form";
import { PasswordCard } from "@/components/settings/password-card";
import { ProfileForm } from "@/components/settings/profile-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/session";
import { fetchAuthProviders } from "@/lib/auth-providers";
import { GithubConnection } from "@/components/settings/github-connection";

const DEFAULT_LINK_ERROR = "Could not connect GitHub. Please try again.";

const LINK_ERROR_MESSAGES = new Map([
  ["email_does_not_match", "Your GitHub account uses a different email address than this account."],
  [
    "account_already_linked_to_different_user",
    "This GitHub account is already connected to another user.",
  ],
  [
    "unable_to_link_account",
    "Could not connect GitHub. Make sure your email address is verified on GitHub.",
  ],
  ["access_denied", "Connecting GitHub was cancelled."],
]);

type SearchParams = Promise<{
  error?: string | string[];
}>;

export default function SettingsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="mx-auto w-full max-w-5xl text-2xl font-semibold">Settings</h1>
      <Card className="mx-auto w-full max-w-5xl">
        <CardHeader>
          <CardTitle className="text-xl">Profile</CardTitle>
          <CardDescription>Your name is shown on the dashboard.</CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<p className="text-muted-foreground">Loading profile...</p>}>
            <CurrentProfileForm />
          </Suspense>
        </CardContent>
      </Card>
      <PasswordCard />
      <Suspense>
        <GithubCard searchParams={searchParams} />
      </Suspense>
      <Card className="mx-auto w-full max-w-5xl border-destructive/50">
        <CardHeader>
          <CardTitle className="text-xl text-destructive">Delete account</CardTitle>
          <CardDescription>
            Deletes your account with all its sessions. This cannot be undone.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DeleteAccountForm />
        </CardContent>
      </Card>
    </div>
  );
}

async function CurrentProfileForm() {
  const user = await getCurrentUser();

  return <ProfileForm name={user.name} email={user.email} />;
}

async function GithubCard({ searchParams }: { searchParams: SearchParams }) {
  const { github } = await fetchAuthProviders();

  if (!github) {
    return null;
  }

  return (
    <Card className="mx-auto w-full max-w-5xl">
      <CardHeader>
        <CardTitle className="text-xl">GitHub</CardTitle>
        <CardDescription>Log in with your GitHub account instead of your password.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-3">
          <Suspense fallback={null}>
            <GithubLinkError searchParams={searchParams} />
          </Suspense>
          <GithubConnection />
        </div>
      </CardContent>
    </Card>
  );
}

async function GithubLinkError({ searchParams }: { searchParams: SearchParams }) {
  const { error } = await searchParams;

  if (!error) {
    return null;
  }
  return (
    <p className="text-sm text-destructive">
      {LINK_ERROR_MESSAGES.get(String(error)) ?? DEFAULT_LINK_ERROR}
    </p>
  );
}
