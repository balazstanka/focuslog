import { Suspense } from "react";
import { RegistrationSwitch } from "@/components/admin/registration-switch";
import { UserList } from "@/components/admin/user-list";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentAdmin } from "@/lib/session";

export default function AdminPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="mx-auto w-full max-w-5xl text-2xl font-semibold">Admin</h1>
      <Suspense
        fallback={<p className="mx-auto w-full max-w-5xl text-muted-foreground">Loading...</p>}
      >
        <AdminSections />
      </Suspense>
    </div>
  );
}

async function AdminSections() {
  const admin = await getCurrentAdmin();

  return (
    <>
      <Card className="mx-auto w-full max-w-5xl">
        <CardHeader>
          <CardTitle className="text-xl">Registration</CardTitle>
          <CardDescription>Existing users can log in either way.</CardDescription>
        </CardHeader>
        <CardContent>
          <RegistrationSwitch />
        </CardContent>
      </Card>
      <Card className="mx-auto w-full max-w-5xl">
        <CardHeader>
          <CardTitle className="text-xl">Users</CardTitle>
          <CardDescription>Admins manage accounts but cannot see their activity.</CardDescription>
        </CardHeader>
        <CardContent>
          <UserList currentUserId={admin.id} />
        </CardContent>
      </Card>
    </>
  );
}
