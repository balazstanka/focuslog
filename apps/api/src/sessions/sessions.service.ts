import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  SessionKindSchema,
  SessionStatusSchema,
  type CurrentSessionResponse,
  type FocusSession,
  type SessionListResponse,
  type SessionRangeQuery,
  type SessionStatus,
  type StartSessionRequest,
  type Activity,
  type SessionWithActivities,
} from "@focuslog/shared";
import { Prisma, PrismaClient, type Activity as ActivityRow } from "../generated/prisma/client";
import { isUniqueViolation } from "../prisma/prisma-errors";
import { findActiveSession, finishIfExpired, withPauses, type SessionRow } from "./session-store";

const ACTIVE_STATUSES: SessionStatus[] = ["running", "paused"];

@Injectable()
export class SessionsService {
  constructor(private readonly prisma: PrismaClient) {}

  findCurrent(userId: string): Promise<CurrentSessionResponse> {
    return this.prisma.$transaction(async (tx) => {
      const session = await findActiveSession(tx, userId, Date.now());
      return { session: session ? toFocusSession(session) : null };
    });
  }

  listInRange(userId: string, { from, to }: SessionRangeQuery): Promise<SessionListResponse> {
    return this.prisma.$transaction(async (tx) => {
      await findActiveSession(tx, userId, Date.now());
      const sessions = await tx.focusSession.findMany({
        where: {
          userId,
          startedAt: { lt: BigInt(to) },
          OR: [{ endedAt: { gt: BigInt(from) } }, { endedAt: null }],
        },
        include: withPauses,
        orderBy: { startedAt: "asc" },
      });
      return { sessions: sessions.map(toFocusSession) };
    });
  }

  async start(
    userId: string,
    { kind, durationMs, deviceIds }: StartSessionRequest,
  ): Promise<FocusSession> {
    const selectedDeviceIds = [...new Set(deviceIds)];
    try {
      return await this.prisma.$transaction(async (tx) => {
        const now = Date.now();
        if (await findActiveSession(tx, userId, now)) {
          throw activeSessionConflict();
        }
        await assertOwnedDevices(tx, userId, selectedDeviceIds);
        const session = await tx.focusSession.create({
          data: {
            userId,
            activeUserId: userId,
            kind,
            status: "running" satisfies SessionStatus,
            startedAt: BigInt(now),
            plannedEndAt: BigInt(now + durationMs),
            recordsOnAllDevices: selectedDeviceIds.length === 0,
            devices: { create: selectedDeviceIds.map((deviceId) => ({ deviceId })) },
          },
          include: withPauses,
        });
        return toFocusSession(session);
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw activeSessionConflict();
      }
      throw error;
    }
  }

  pause(userId: string, sessionId: string): Promise<FocusSession> {
    return this.prisma.$transaction(async (tx) => {
      const now = BigInt(Date.now());
      await findOwnedSession(tx, userId, sessionId, now);
      await transitionStatus(tx, sessionId, ["running"], { status: "paused" });
      await tx.sessionPause.create({ data: { sessionId, startedAt: now } });
      return toFocusSession(await loadSession(tx, sessionId));
    });
  }

  resume(userId: string, sessionId: string): Promise<FocusSession> {
    return this.prisma.$transaction(async (tx) => {
      const now = BigInt(Date.now());
      const session = await findOwnedSession(tx, userId, sessionId, now);
      const openPause = findOpenPause(session);
      if (!openPause) {
        throw new ConflictException("Session is not paused");
      }
      await transitionStatus(tx, sessionId, ["paused"], {
        status: "running",
        plannedEndAt: session.plannedEndAt + (now - openPause.startedAt),
      });
      await tx.sessionPause.update({ where: { id: openPause.id }, data: { endedAt: now } });
      return toFocusSession(await loadSession(tx, sessionId));
    });
  }

  stop(userId: string, sessionId: string): Promise<FocusSession> {
    return this.prisma.$transaction(async (tx) => {
      const now = BigInt(Date.now());
      await findOwnedSession(tx, userId, sessionId, now);
      await transitionStatus(tx, sessionId, ACTIVE_STATUSES, {
        status: "cancelled",
        endedAt: now,
        activeUserId: null,
      });
      await tx.sessionPause.updateMany({
        where: { sessionId, endedAt: null },
        data: { endedAt: now },
      });
      return toFocusSession(await loadSession(tx, sessionId));
    });
  }

  async findWithActivities(
    sessionId: string,
    userId: string,
    limit: number,
  ): Promise<SessionWithActivities> {
    return this.prisma.$transaction(async (tx) => {
      const session = await findOwnedSession(tx, userId, sessionId, BigInt(Date.now()));

      const activities = await tx.activity.findMany({
        where: { sessionId: session.id },
        orderBy: { startedAt: "asc" },
        take: limit,
      });

      return { ...toFocusSession(session), activities: activities.map(toActivity) };
    });
  }
}

async function assertOwnedDevices(
  tx: Prisma.TransactionClient,
  userId: string,
  deviceIds: string[],
) {
  if (deviceIds.length === 0) {
    return;
  }
  const ownedCount = await tx.device.count({ where: { userId, id: { in: deviceIds } } });
  if (ownedCount !== deviceIds.length) {
    throw new BadRequestException("Unknown device");
  }
}

async function findOwnedSession(
  tx: Prisma.TransactionClient,
  userId: string,
  sessionId: string,
  now: bigint,
) {
  const session = await tx.focusSession.findFirst({
    where: { id: sessionId, userId },
    include: withPauses,
  });
  if (!session) {
    throw new NotFoundException("Session not found");
  }
  return finishIfExpired(tx, session, now);
}

async function transitionStatus(
  tx: Prisma.TransactionClient,
  sessionId: string,
  from: SessionStatus[],
  data: Prisma.FocusSessionUpdateManyMutationInput & { status: SessionStatus },
) {
  const { count } = await tx.focusSession.updateMany({
    where: { id: sessionId, status: { in: from } },
    data,
  });
  if (count === 0) {
    throw new ConflictException(`Session is not ${from.join(" or ")}`);
  }
}

function loadSession(tx: Prisma.TransactionClient, sessionId: string) {
  return tx.focusSession.findUniqueOrThrow({ where: { id: sessionId }, include: withPauses });
}

function findOpenPause(session: SessionRow) {
  return session.pauses.find((pause) => pause.endedAt === null);
}

function toFocusSession(session: SessionRow): FocusSession {
  return {
    id: session.id,
    kind: SessionKindSchema.parse(session.kind),
    status: SessionStatusSchema.parse(session.status),
    startedAt: Number(session.startedAt),
    plannedEndAt: Number(session.plannedEndAt),
    endedAt: toNullableNumber(session.endedAt),
    pauses: session.pauses.map((pause) => ({
      startedAt: Number(pause.startedAt),
      endedAt: toNullableNumber(pause.endedAt),
    })),
  };
}

function toNullableNumber(value: bigint | null) {
  return value === null ? null : Number(value);
}

function activeSessionConflict() {
  return new ConflictException("Another session is already running or paused");
}

function toActivity(activity: ActivityRow): Activity {
  return {
    id: activity.id,
    startedAt: Number(activity.startedAt),
    endedAt: Number(activity.endedAt),
    appName: activity.appName,
    title: activity.title,
  };
}
