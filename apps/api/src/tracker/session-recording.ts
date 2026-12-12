import type { Prisma } from "../generated/prisma/client";
import type { SessionRow } from "../sessions/session-store";

export async function isRecordedOnDevice(
  tx: Prisma.TransactionClient,
  session: SessionRow,
  deviceId: string,
) {
  if (session.kind !== "work") {
    return false;
  }
  if (session.recordsOnAllDevices) {
    return true;
  }
  const selection = await tx.focusSessionDevice.findUnique({
    where: { sessionId_deviceId: { sessionId: session.id, deviceId } },
  });
  return selection !== null;
}
