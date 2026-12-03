import path from "node:path";
import type { NextConfig } from "next";
import { env } from "./lib/env";

const workspaceRoot = path.join(__dirname, "../..");

const nextConfig: NextConfig = {
  output: env.NEXT_OUTPUT,
  outputFileTracingRoot: workspaceRoot,
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${env.API_URL}/api/:path*` }];
  },
  experimental: {
    agentFeedback: true,
    agentUpgrade: "security",
  },
  transpilePackages: ["@focuslog/shared"],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    root: workspaceRoot,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
