import { PrismaClient } from "../generated/prisma/client";

export const INSTANCE_SETTINGS_ID = "instance";

export async function isRegistrationOpen(prisma: PrismaClient) {
  const settings = await prisma.instanceSettings.findUnique({
    where: { id: INSTANCE_SETTINGS_ID },
  });
  if (settings?.isRegistrationEnabled ?? true) {
    return true;
  }
  // Without users nobody could open it again.
  return (await prisma.user.count()) === 0;
}
