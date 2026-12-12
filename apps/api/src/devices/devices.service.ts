import { Injectable, NotFoundException } from "@nestjs/common";
import type { CreateDeviceResponse, Device, DeviceListResponse } from "@focuslog/shared";
import { Prisma, PrismaClient, type Device as DeviceRow } from "../generated/prisma/client";
import { generateDeviceKey, hashDeviceKey } from "./device-key";

const ONLINE_WINDOW_MS = 30_000;

@Injectable()
export class DevicesService {
  constructor(private readonly prisma: PrismaClient) {}

  async list(userId: string): Promise<DeviceListResponse> {
    const devices = await this.prisma.device.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
    });
    return { devices: devices.map(toDevice) };
  }

  async create(userId: string, name: string): Promise<CreateDeviceResponse> {
    const apiKey = generateDeviceKey();
    const device = await this.prisma.device.create({
      data: { userId, name, keyHash: hashDeviceKey(apiKey) },
    });
    return { device: toDevice(device), apiKey };
  }

  rename(userId: string, deviceId: string, name: string): Promise<Device> {
    return this.prisma.$transaction(async (tx) => {
      await findOwnedDevice(tx, userId, deviceId);
      return toDevice(await tx.device.update({ where: { id: deviceId }, data: { name } }));
    });
  }

  delete(userId: string, deviceId: string): Promise<Device> {
    return this.prisma.$transaction(async (tx) => {
      const device = await findOwnedDevice(tx, userId, deviceId);
      await tx.device.deleteMany({ where: { id: deviceId, userId } });
      return toDevice(device);
    });
  }
}

async function findOwnedDevice(tx: Prisma.TransactionClient, userId: string, deviceId: string) {
  const device = await tx.device.findFirst({ where: { id: deviceId, userId } });
  if (!device) {
    throw new NotFoundException("Device not found");
  }
  return device;
}

function toDevice(device: DeviceRow): Device {
  const lastSeenAt = device.lastSeenAt === null ? null : Number(device.lastSeenAt);
  return {
    id: device.id,
    name: device.name,
    platform: device.platform,
    lastSeenAt,
    isOnline: lastSeenAt !== null && Date.now() - lastSeenAt <= ONLINE_WINDOW_MS,
  };
}
