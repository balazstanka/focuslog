import { Module } from "@nestjs/common";
import { AuthProvidersController } from "./auth-providers.controller";

@Module({ controllers: [AuthProvidersController] })
export class AuthProvidersModule {}
