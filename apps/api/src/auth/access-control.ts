import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements } from "better-auth/plugins/admin/access";
import type { UserRole } from "@focuslog/shared";

export const accessControl = createAccessControl(defaultStatements);

// Admins must not see other users' activity. Impersonating them, or changing their
// password or email, would let an admin sign in as them, so those are left out.
export const roles = {
  user: accessControl.newRole({ user: [], session: [] }),
  admin: accessControl.newRole({ user: ["list", "set-role", "ban", "delete"], session: [] }),
} satisfies Record<UserRole, unknown>;
