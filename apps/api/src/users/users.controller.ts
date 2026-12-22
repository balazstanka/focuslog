import { Body, Controller, Get, HttpCode, Post, Req } from "@nestjs/common";
import { ApiCookieAuth, ApiTags } from "@nestjs/swagger";
import { Session, type UserSession } from "@thallesp/nestjs-better-auth";
import type { Request } from "express";
import { createZodDto, ZodResponse } from "nestjs-zod";
import {
  CurrentUserSchema,
  PasswordStatusSchema,
  SetPasswordRequestSchema,
} from "@focuslog/shared";
import { UsersService } from "./users.service";

class CurrentUserDto extends createZodDto(CurrentUserSchema) {}

class SetPasswordRequestDto extends createZodDto(SetPasswordRequestSchema) {}

class PasswordStatusDto extends createZodDto(PasswordStatusSchema) {}

@ApiTags("users")
@ApiCookieAuth()
@Controller("users")
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get("me")
  @ZodResponse({ type: CurrentUserDto })
  getCurrentUser(@Session() session: UserSession) {
    return this.usersService.findCurrentUser(session.user.id);
  }

  @Post("me/password")
  @HttpCode(200)
  @ZodResponse({ status: 200, type: PasswordStatusDto })
  setPassword(@Body() body: SetPasswordRequestDto, @Req() request: Request) {
    return this.usersService.setPassword(body.newPassword, request.headers);
  }
}
