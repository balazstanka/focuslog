import { Module } from "@nestjs/common";
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from "@nestjs/core";
import { SentryGlobalFilter, SentryModule } from "@sentry/nestjs/setup";
import { AuthModule } from "@thallesp/nestjs-better-auth";
import { ZodSerializerInterceptor, ZodValidationPipe } from "nestjs-zod";
import { auth } from "./auth/auth";
import { DevicesModule } from "./devices/devices.module";
import { HealthModule } from "./health/health.module";
import { PrismaModule } from "./prisma/prisma.module";
import { RegistrationModule } from "./registration/registration.module";
import { UsersModule } from "./users/users.module";
import { SessionsModule } from "./sessions/sessions.module";
import { TrackerModule } from "./tracker/tracker.module";
import { AuthProvidersModule } from "./auth-providers/auth-providers.module";

// A full activity batch is larger than the parser's 100 kB default.
const JSON_BODY_LIMIT = "4mb";

@Module({
  imports: [
    SentryModule.forRoot(),
    PrismaModule,
    AuthModule.forRoot({ auth, bodyParser: { json: { limit: JSON_BODY_LIMIT } } }),
    HealthModule,
    RegistrationModule,
    UsersModule,
    SessionsModule,
    DevicesModule,
    TrackerModule,
    AuthProvidersModule,
  ],
  providers: [
    { provide: APP_FILTER, useClass: SentryGlobalFilter },
    { provide: APP_PIPE, useClass: ZodValidationPipe },
    { provide: APP_INTERCEPTOR, useClass: ZodSerializerInterceptor },
  ],
})
export class AppModule {}
