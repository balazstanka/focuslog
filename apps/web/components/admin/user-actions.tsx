"use client";

import type { ManagedUser } from "@focuslog/shared";
import { UserActionDialog } from "@/components/admin/user-action-dialog";
import { useBanUser, useRemoveUser, useSetUserRole, useUnbanUser } from "@/lib/admin-api";

export function UserActions({ user }: { user: ManagedUser }) {
  return (
    <div className="flex flex-wrap gap-2">
      <RoleDialog user={user} />
      {user.banned ? <UnbanDialog user={user} /> : <BanDialog user={user} />}
      <DeleteUserDialog user={user} />
    </div>
  );
}

function RoleDialog({ user }: { user: ManagedUser }) {
  const setUserRole = useSetUserRole();
  const isAdmin = user.role === "admin";

  return (
    <UserActionDialog
      label={isAdmin ? "Remove admin" : "Make admin"}
      title={isAdmin ? `Remove ${user.name} as admin?` : `Make ${user.name} an admin?`}
      description={
        isAdmin
          ? "They can no longer manage users or registration."
          : "They can manage every user, including you, and open or close registration."
      }
      variant="outline"
      mutation={setUserRole}
      variables={{ userId: user.id, role: isAdmin ? "user" : "admin" }}
    />
  );
}

function BanDialog({ user }: { user: ManagedUser }) {
  const banUser = useBanUser();

  return (
    <UserActionDialog
      label="Ban"
      title={`Ban ${user.name}?`}
      description="They are logged out everywhere, cannot log in again, and their trackers stop. Their data is kept."
      variant="outline"
      mutation={banUser}
      variables={user.id}
    />
  );
}

function UnbanDialog({ user }: { user: ManagedUser }) {
  const unbanUser = useUnbanUser();

  return (
    <UserActionDialog
      label="Unban"
      title={`Unban ${user.name}?`}
      description="They can log in again and their device keys work again. They have to restart their trackers."
      variant="outline"
      mutation={unbanUser}
      variables={user.id}
    />
  );
}

function DeleteUserDialog({ user }: { user: ManagedUser }) {
  const removeUser = useRemoveUser();

  return (
    <UserActionDialog
      label="Delete"
      title={`Delete ${user.name}?`}
      description="Their account, sessions, devices and activity are deleted permanently."
      variant="destructive"
      mutation={removeUser}
      variables={user.id}
    />
  );
}
