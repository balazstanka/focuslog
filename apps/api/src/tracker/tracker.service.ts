import { HttpException, Injectable } from "@nestjs/common";
import {
  PROTOCOL_VERSION,
  SessionStatusSchema,
  type HandshakeRequest,
  type HandshakeResponse,
  type HeartbeatResponse,
  type TrackerSession,
} from "@focuslog/shared";
import { Prisma, PrismaClient } from "../generated/prisma/client";
import { findActiveSession, type SessionRow } from "../sessions/session-store";
import type { AuthenticatedDevice } from "./device-auth.guard";
import { isRecordedOnDevice } from "./session-recording";

const HTTP_UPGRADE_REQUIRED = 426;

@Injectable()
export class TrackerService {
  constructor(private readonly prisma: PrismaClient) {}

  async handshake(
    device: AuthenticatedDevice,
    { protocolVersion, platform }: HandshakeRequest,
  ): Promise<HandshakeResponse> {
    if (protocolVersion !== PROTOCOL_VERSION) {
      throw new HttpException(
        `The server speaks protocol ${PROTOCOL_VERSION}, the tracker ${protocolVersion}. Update the tracker.`,
        HTTP_UPGRADE_REQUIRED,
      );
    }
    const heartbeat = await this.recordContact(device, { platform });
    return { deviceId: device.id, ...heartbeat };
  }

  heartbeat(device: AuthenticatedDevice): Promise<HeartbeatResponse> {
    return this.recordContact(device, {});
  }

  private recordContact(
    device: AuthenticatedDevice,
    data: Prisma.DeviceUpdateManyMutationInput,
  ): Promise<HeartbeatResponse> {
    return this.prisma.$transaction(async (tx) => {
      const now = Date.now();
      await tx.device.updateMany({
        where: { id: device.id },
        data: { ...data, lastSeenAt: BigInt(now) },
      });
      const session = await findActiveSession(tx, device.userId, now);
      const isRecorded = session !== null && (await isRecordedOnDevice(tx, session, device.id));
      return { serverTime: now, session: isRecorded ? toTrackerSession(session) : null };
    });
  }
}

function toTrackerSession(session: SessionRow): TrackerSession {
  return {
    id: session.id,
    status: SessionStatusSchema.parse(session.status),
    startedAt: Number(session.startedAt),
    plannedEndAt: Number(session.plannedEndAt),
  };
}
