import type { IncomingHttpHeaders } from "node:http";
import { HttpException, Injectable, NotFoundException } from "@nestjs/common";
import { isAPIError } from "better-auth/api";
import { fromNodeHeaders } from "better-auth/node";
import type { PasswordStatus } from "@focuslog/shared";
import { auth } from "../auth/auth";
import { PrismaClient } from "../generated/prisma/client";

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaClient) {}

  async findCurrentUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true },
    });
    if (!user) {
      throw new NotFoundException();
    }
    return user;
  }

  async setPassword(newPassword: string, headers: IncomingHttpHeaders): Promise<PasswordStatus> {
    try {
      await auth.api.setPassword({ body: { newPassword }, headers: fromNodeHeaders(headers) });
    } catch (error) {
      throw toHttpException(error);
    }
    return { hasPassword: true };
  }
}

// Nest answers any error that isn't an HttpException with 500 and hides its message.
function toHttpException(error: unknown) {
  if (!isAPIError(error)) {
    return error;
  }
  return new HttpException({ message: error.message }, error.statusCode);
}
