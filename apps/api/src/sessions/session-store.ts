import type { SessionStatus } from "@focuslog/shared";
import type { Prisma } from "../generated/prisma/client";

export const withPauses = {
  pauses: { orderBy: { startedAt: "asc" } },
} satisfies Prisma.FocusSessionInclude;

export type SessionRow = Prisma.FocusSessionGetPayload<{ include: typeof withPauses }>;

export async function findActiveSession(tx: Prisma.TransactionClient, userId: string, now: number) {
  const session = await tx.focusSession.findUnique({
    where: { activeUserId: userId },
    include: withPauses,
  });
  if (!session) {
    return null;
  }
  const current = await finishIfExpired(tx, session, BigInt(now));
  return current.activeUserId ? current : null;
}

export async function finishIfExpired(
  tx: Prisma.TransactionClient,
  session: SessionRow,
  now: bigint,
): Promise<SessionRow> {
  if (session.status !== "running" || now < session.plannedEndAt) {
    return session;
  }
  return tx.focusSession.update({
    where: { id: session.id },
    data: {
      status: "finished" satisfies SessionStatus,
      endedAt: session.plannedEndAt,
      activeUserId: null,
    },
    include: withPauses,
  });
}
