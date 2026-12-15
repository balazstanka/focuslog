"use client";

import { useState } from "react";
import type { ManagedUser } from "@focuslog/shared";
import { UserActions } from "@/components/admin/user-actions";
import { Button } from "@/components/ui/button";
import { USERS_PAGE_SIZE, useUsers } from "@/lib/admin-api";

export function UserList({ currentUserId }: { currentUserId: string }) {
  const [page, setPage] = useState(0);
  const users = useUsers(page);

  if (users.isPending) {
    return <p className="text-muted-foreground">Loading users...</p>;
  }
  if (!users.data) {
    return <p className="text-sm text-destructive">Could not load the users.</p>;
  }

  const pageCount = Math.ceil(users.data.total / USERS_PAGE_SIZE);
  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col divide-y divide-border">
        {users.data.users.map((user) => (
          <UserRow key={user.id} user={user} isCurrentUser={user.id === currentUserId} />
        ))}
      </ul>
      {(pageCount > 1 || page > 0) && (
        <div className="flex items-center justify-end gap-3">
          <span className="text-sm text-muted-foreground tabular-nums">
            Page {page + 1} of {pageCount}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page === 0}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page + 1 >= pageCount}
            onClick={() => setPage(page + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}

function UserRow({ user, isCurrentUser }: { user: ManagedUser; isCurrentUser: boolean }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="font-medium break-words">
          {isCurrentUser ? `${user.name} (you)` : user.name}
        </p>
        <p className="text-sm break-words text-muted-foreground">
          {user.email} · {user.role === "admin" ? "Admin" : "User"}
          {user.banned && <span className="text-destructive"> · Banned</span>}
        </p>
      </div>
      {!isCurrentUser && <UserActions user={user} />}
    </li>
  );
}
