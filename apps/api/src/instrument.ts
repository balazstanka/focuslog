import * as Sentry from "@sentry/nestjs";
import { env } from "./config/env";

const UNTRACED_PATHS = ["/api/health", "/api/tracker/heartbeat"];

if (env.SENTRY_DSN) {
  Sentry.init({
    dsn: env.SENTRY_DSN,
    tracesSampler: ({ attributes }) =>
      UNTRACED_PATHS.includes(String(attributes?.["url.path"])) ? 0 : 0.1,
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      databaseQueryData: false,
      stackFrameVariables: false,
    },
  });
}
