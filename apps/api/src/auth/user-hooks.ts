import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { SetUserRoleRequestSchema, type UserRole } from "@focuslog/shared";
import { prisma } from "../prisma/prisma-client";
import { isRegistrationOpen } from "../registration/registration-status";

const ADMIN_ROLE: UserRole = "admin";

export async function prepareNewUser() {
  if ((await prisma.user.count()) === 0) {
    return { data: { role: ADMIN_ROLE } };
  }
  if (!(await isRegistrationOpen(prisma))) {
    throw new APIError("FORBIDDEN", {
      code: "registration_closed",
      message: "Registration is closed",
    });
  }
}

export const guardRoleChange = createAuthMiddleware(async (ctx) => {
  if (ctx.path !== "/admin/set-role") {
    return;
  }
  const request = SetUserRoleRequestSchema.safeParse(ctx.body);
  if (!request.success) {
    throw new APIError("BAD_REQUEST", { message: "Invalid user or role" });
  }
  const session = await getSessionFromCtx(ctx);
  if (session?.user.id === request.data.userId) {
    throw new APIError("BAD_REQUEST", { message: "You cannot change your own role" });
  }
});

export async function assertNotLastAdmin({ id }: { id: string }) {
  const user = await prisma.user.findUnique({ where: { id }, select: { role: true } });
  if (user?.role !== ADMIN_ROLE) {
    return;
  }
  const otherUsers = await prisma.user.count({ where: { id: { not: id } } });
  if (otherUsers === 0) {
    return;
  }
  const otherAdmins = await prisma.user.count({
    where: { id: { not: id }, role: ADMIN_ROLE, banned: false },
  });
  if (otherAdmins === 0) {
    throw new APIError("BAD_REQUEST", {
      message: "You are the only admin. Make another user an admin first.",
    });
  }
}
