import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { admin, openAPI } from "better-auth/plugins";
import { env } from "../config/env";
import { prisma } from "../prisma/prisma-client";
import { accessControl, roles } from "./access-control";
import { assertNotLastAdmin, guardRoleChange, prepareNewUser } from "./user-hooks";

export const auth = betterAuth({
  basePath: "/api/auth",
  database: prismaAdapter(prisma, { provider: env.DATABASE_PROVIDER }),
  emailAndPassword: { enabled: true },
  plugins: [openAPI(), admin({ ac: accessControl, roles })],
  hooks: { before: guardRoleChange },
  databaseHooks: { user: { create: { before: prepareNewUser } } },
  trustedOrigins: [env.WEB_ORIGIN],
  user: { deleteUser: { enabled: true, beforeDelete: assertNotLastAdmin } },
  socialProviders: {
    github: {
      enabled: Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET),
      clientId: env.GITHUB_CLIENT_ID,
      clientSecret: env.GITHUB_CLIENT_SECRET,
    },
  },
});
