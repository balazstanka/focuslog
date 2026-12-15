import {
  createParamDecorator,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from "@nestjs/common";
import type { Request } from "express";
import { hashDeviceKey } from "../devices/device-key";
import { PrismaClient } from "../generated/prisma/client";

const BEARER_PATTERN = /^Bearer (\S+)$/i;

export type AuthenticatedDevice = { id: string; userId: string };

type DeviceRequest = Request & { device?: AuthenticatedDevice };

@Injectable()
export class DeviceAuthGuard implements CanActivate {
  constructor(private readonly prisma: PrismaClient) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<DeviceRequest>();
    const apiKey = BEARER_PATTERN.exec(request.headers.authorization ?? "")?.[1];
    if (!apiKey) {
      throw new UnauthorizedException("Missing API key");
    }
    const device = await this.prisma.device.findUnique({
      where: { keyHash: hashDeviceKey(apiKey) },
      select: { id: true, userId: true, user: { select: { banned: true } } },
    });
    if (!device) {
      throw new UnauthorizedException("Invalid API key");
    }
    if (device.user.banned) {
      throw new ForbiddenException("This account is banned");
    }
    request.device = { id: device.id, userId: device.userId };
    return true;
  }
}

export const CurrentDevice = createParamDecorator((_data: unknown, context: ExecutionContext) => {
  return context.switchToHttp().getRequest<DeviceRequest>().device;
});
