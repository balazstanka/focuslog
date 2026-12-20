import { Controller, Get } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AllowAnonymous } from "@thallesp/nestjs-better-auth";
import { createZodDto, ZodResponse } from "nestjs-zod";
import { AuthProvidersSchema, type AuthProviders } from "@focuslog/shared";
import { isGithubLoginEnabled } from "../config/env";

class AuthProvidersDto extends createZodDto(AuthProvidersSchema) {}

@ApiTags("auth-providers")
@AllowAnonymous()
@Controller("auth-providers")
export class AuthProvidersController {
  @Get()
  @ZodResponse({ type: AuthProvidersDto })
  getAuthProviders(): AuthProviders {
    return { github: isGithubLoginEnabled };
  }
}
