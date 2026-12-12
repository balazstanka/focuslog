import { Body, Controller, Delete, Get, Param, Patch, Post } from "@nestjs/common";
import { ApiCookieAuth, ApiTags } from "@nestjs/swagger";
import { Session, type UserSession } from "@thallesp/nestjs-better-auth";
import { createZodDto, ZodResponse } from "nestjs-zod";
import {
  CreateDeviceRequestSchema,
  CreateDeviceResponseSchema,
  DeviceIdParamsSchema,
  DeviceListResponseSchema,
  DeviceSchema,
  RenameDeviceRequestSchema,
} from "@focuslog/shared";
import { DevicesService } from "./devices.service";

class DeviceDto extends createZodDto(DeviceSchema) {}
class DeviceListResponseDto extends createZodDto(DeviceListResponseSchema) {}
class DeviceIdParamsDto extends createZodDto(DeviceIdParamsSchema) {}
class CreateDeviceRequestDto extends createZodDto(CreateDeviceRequestSchema) {}
class CreateDeviceResponseDto extends createZodDto(CreateDeviceResponseSchema) {}
class RenameDeviceRequestDto extends createZodDto(RenameDeviceRequestSchema) {}

@ApiTags("devices")
@ApiCookieAuth()
@Controller("devices")
export class DevicesController {
  constructor(private readonly devicesService: DevicesService) {}

  @Get()
  @ZodResponse({ status: 200, type: DeviceListResponseDto })
  listDevices(@Session() userSession: UserSession) {
    return this.devicesService.list(userSession.user.id);
  }

  @Post()
  @ZodResponse({ status: 201, type: CreateDeviceResponseDto })
  createDevice(@Session() userSession: UserSession, @Body() body: CreateDeviceRequestDto) {
    return this.devicesService.create(userSession.user.id, body.name);
  }

  @Patch(":id")
  @ZodResponse({ status: 200, type: DeviceDto })
  renameDevice(
    @Session() userSession: UserSession,
    @Param() params: DeviceIdParamsDto,
    @Body() body: RenameDeviceRequestDto,
  ) {
    return this.devicesService.rename(userSession.user.id, params.id, body.name);
  }

  @Delete(":id")
  @ZodResponse({ status: 200, type: DeviceDto })
  deleteDevice(@Session() userSession: UserSession, @Param() params: DeviceIdParamsDto) {
    return this.devicesService.delete(userSession.user.id, params.id);
  }
}
