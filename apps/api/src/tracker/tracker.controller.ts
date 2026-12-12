import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { AllowAnonymous } from "@thallesp/nestjs-better-auth";
import { createZodDto, ZodResponse } from "nestjs-zod";
import {
  ActivityBatchResponseSchema,
  ActivityBatchSchema,
  HandshakeRequestSchema,
  HandshakeResponseSchema,
  HeartbeatResponseSchema,
} from "@focuslog/shared";
import { ActivitiesService } from "./activities.service";
import { CurrentDevice, DeviceAuthGuard, type AuthenticatedDevice } from "./device-auth.guard";
import { TrackerService } from "./tracker.service";

class HandshakeRequestDto extends createZodDto(HandshakeRequestSchema) {}
class HandshakeResponseDto extends createZodDto(HandshakeResponseSchema) {}
class HeartbeatResponseDto extends createZodDto(HeartbeatResponseSchema) {}
class ActivityBatchDto extends createZodDto(ActivityBatchSchema) {}
class ActivityBatchResponseDto extends createZodDto(ActivityBatchResponseSchema) {}

// Anonymous only for better-auth: DeviceAuthGuard requires an API key instead of a web session.
@ApiTags("tracker")
@ApiBearerAuth()
@AllowAnonymous()
@UseGuards(DeviceAuthGuard)
@Controller("tracker")
export class TrackerController {
  constructor(
    private readonly trackerService: TrackerService,
    private readonly activitiesService: ActivitiesService,
  ) {}

  @Post("handshake")
  @ZodResponse({ status: 200, type: HandshakeResponseDto })
  handshake(@CurrentDevice() device: AuthenticatedDevice, @Body() body: HandshakeRequestDto) {
    return this.trackerService.handshake(device, body);
  }

  @Post("heartbeat")
  @ZodResponse({ status: 200, type: HeartbeatResponseDto })
  heartbeat(@CurrentDevice() device: AuthenticatedDevice) {
    return this.trackerService.heartbeat(device);
  }

  @Post("activities")
  @ZodResponse({ status: 200, type: ActivityBatchResponseDto })
  uploadActivities(@CurrentDevice() device: AuthenticatedDevice, @Body() body: ActivityBatchDto) {
    return this.activitiesService.store(device, body);
  }
}
