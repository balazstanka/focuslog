import { randomUUID } from "node:crypto";
import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import type { Activity, ActivityBatch, ActivityBatchResponse } from "@focuslog/shared";
import { Prisma, PrismaClient } from "../generated/prisma/client";
import { isUniqueViolation } from "../prisma/prisma-errors";
import { finishIfExpired, withPauses, type SessionRow } from "../sessions/session-store";
import type { AuthenticatedDevice } from "./device-auth.guard";
import { findRecordableIntervals, type Interval, type Pause } from "./recordable-intervals";
import { isRecordedOnDevice } from "./session-recording";

@Injectable()
export class ActivitiesService {
  constructor(private readonly prisma: PrismaClient) {}

  async store(device: AuthenticatedDevice, batch: ActivityBatch): Promise<ActivityBatchResponse> {
    try {
      return await this.storeNewActivities(device, batch);
    } catch (error) {
      if (!isUniqueViolation(error)) {
        throw error;
      }
      // A concurrent resend stored the same ids first; the second run sees and skips them.
      return this.storeNewActivities(device, batch);
    }
  }

  private storeNewActivities(
    device: AuthenticatedDevice,
    { sessionId, activities }: ActivityBatch,
  ): Promise<ActivityBatchResponse> {
    return this.prisma.$transaction(async (tx) => {
      const now = Date.now();
      const session = await findRecordedSession(tx, device, sessionId, now);
      const sessionWindow = toSessionWindow(session, now);
      const pauses = session.pauses.map(toPause);
      const newActivities = await removeStoredActivities(tx, activities);

      const rows = newActivities.flatMap((activity) =>
        findRecordableIntervals(activity, sessionWindow, pauses).map((interval, index) => ({
          id: index === 0 ? activity.id : randomUUID(),
          sessionId,
          deviceId: device.id,
          startedAt: BigInt(interval.startedAt),
          endedAt: BigInt(interval.endedAt),
          appName: activity.appName,
          title: activity.title,
          receivedAt: BigInt(now),
        })),
      );
      const { count } = await tx.activity.createMany({ data: rows });
      return { stored: count };
    });
  }
}

async function findRecordedSession(
  tx: Prisma.TransactionClient,
  device: AuthenticatedDevice,
  sessionId: string,
  now: number,
) {
  const session = await tx.focusSession.findFirst({
    where: { id: sessionId, userId: device.userId },
    include: withPauses,
  });
  if (!session) {
    throw new NotFoundException("Session not found");
  }
  if (!(await isRecordedOnDevice(tx, session, device.id))) {
    throw new ConflictException("This device doesn't record this session");
  }
  return finishIfExpired(tx, session, BigInt(now));
}

async function removeStoredActivities(tx: Prisma.TransactionClient, activities: Activity[]) {
  const activitiesById = new Map(activities.map((activity) => [activity.id, activity]));
  const stored = await tx.activity.findMany({
    where: { id: { in: [...activitiesById.keys()] } },
    select: { id: true },
  });
  for (const { id } of stored) {
    activitiesById.delete(id);
  }
  return [...activitiesById.values()];
}

// Nothing may end after the server's current time: a pause can still start from there.
function toSessionWindow(session: SessionRow, now: number): Interval {
  const sessionEnd = Number(session.endedAt ?? session.plannedEndAt);
  return { startedAt: Number(session.startedAt), endedAt: Math.min(sessionEnd, now) };
}

function toPause(pause: SessionRow["pauses"][number]): Pause {
  return {
    startedAt: Number(pause.startedAt),
    endedAt: pause.endedAt === null ? null : Number(pause.endedAt),
  };
}
