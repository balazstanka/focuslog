import { Suspense } from "react";
import { DeleteAccountForm } from "@/components/settings/delete-account-form";
import { PasswordForm } from "@/components/settings/password-form";
import { ProfileForm } from "@/components/settings/profile-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/session";

export default function SettingsPage() {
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
      <Card className="mx-auto w-full max-w-5xl">
        <CardHeader>
          <CardTitle className="text-xl">Password</CardTitle>
          <CardDescription>Changing it logs you out on every other device.</CardDescription>
        </CardHeader>
        <CardContent>
          <PasswordForm />
        </CardContent>
      </Card>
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
