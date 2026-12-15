import { Injectable } from "@nestjs/common";
import type { Registration } from "@focuslog/shared";
import { PrismaClient } from "../generated/prisma/client";
import { INSTANCE_SETTINGS_ID, isRegistrationOpen } from "./registration-status";

@Injectable()
export class RegistrationService {
  constructor(private readonly prisma: PrismaClient) {}

  async find(): Promise<Registration> {
    return { isOpen: await isRegistrationOpen(this.prisma) };
  }

  async update({ isOpen }: Registration): Promise<Registration> {
    await this.prisma.instanceSettings.upsert({
      where: { id: INSTANCE_SETTINGS_ID },
      create: { id: INSTANCE_SETTINGS_ID, isRegistrationEnabled: isOpen },
      update: { isRegistrationEnabled: isOpen },
    });
    return { isOpen };
  }
}
