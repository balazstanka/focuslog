FROM node:26.11.1-bookworm-slim AS base
# Prisma picks its engine by the installed OpenSSL version.
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates openssl \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /repo

FROM base AS workspace
RUN apt-get update \
  && apt-get install -y --no-install-recommends g++ make python3 \
  && rm -rf /var/lib/apt/lists/* \
  && npm install -g pnpm@12.10.1
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/

FROM workspace AS api-build
# Dev dependencies are needed at runtime too: SWC compiles the source on start
# and the Prisma CLI applies the migrations.
RUN pnpm install --frozen-lockfile --filter "@focuslog/api..."
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN cd apps/api \
  && DATABASE_PROVIDER=postgresql DATABASE_URL=postgresql://build node_modules/.bin/prisma generate

FROM base AS api
ENV NODE_ENV=production DATABASE_PROVIDER=postgresql PORT=3001
COPY --from=api-build --chown=node:node /repo /repo
WORKDIR /repo/apps/api
USER node
EXPOSE 3001
CMD ["sh", "-c", "node_modules/.bin/prisma migrate deploy && exec node --enable-source-maps --import ./scripts/register-swc.ts --import ./src/instrument.ts src/main.ts"]

FROM workspace AS web-build
RUN pnpm install --frozen-lockfile --filter "@focuslog/web..."
COPY packages/shared packages/shared
COPY apps/web apps/web
# Next.js writes the rewrite target into the build output, so API_URL is fixed here.
ARG API_URL=http://api:3001
ENV API_URL=$API_URL NEXT_OUTPUT=standalone NEXT_TELEMETRY_DISABLED=1
RUN cd apps/web && node_modules/.bin/next build

FROM node:26.11.1-bookworm-slim AS web
ARG API_URL=http://api:3001
ENV NODE_ENV=production API_URL=$API_URL HOSTNAME=0.0.0.0 PORT=3000 NEXT_TELEMETRY_DISABLED=1
WORKDIR /repo
COPY --from=web-build --chown=node:node /repo/apps/web/.next/standalone ./
COPY --from=web-build --chown=node:node /repo/apps/web/.next/static apps/web/.next/static
COPY --from=web-build --chown=node:node /repo/apps/web/public apps/web/public
USER node
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
