import { Body, Controller, Get, Put } from "@nestjs/common";
import { ApiCookieAuth, ApiTags } from "@nestjs/swagger";
import { AllowAnonymous, Roles } from "@thallesp/nestjs-better-auth";
import { createZodDto, ZodResponse } from "nestjs-zod";
import { RegistrationSchema } from "@focuslog/shared";
import { RegistrationService } from "./registration.service";

class RegistrationDto extends createZodDto(RegistrationSchema) {}

@ApiTags("registration")
@Controller("registration")
export class RegistrationController {
  constructor(private readonly registrationService: RegistrationService) {}

  @Get()
  @AllowAnonymous()
  @ZodResponse({ status: 200, type: RegistrationDto })
  getRegistration() {
    return this.registrationService.find();
  }

  @Put()
  @Roles(["admin"])
  @ApiCookieAuth()
  @ZodResponse({ status: 200, type: RegistrationDto })
  updateRegistration(@Body() body: RegistrationDto) {
    return this.registrationService.update(body);
  }
}
