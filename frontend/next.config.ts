import type { NextConfig } from "next";

/** Set by scripts/share.sh: the page forwards the server's routes, so one public link carries both. */
const SERVER = process.env.API_PROXY_URL;
const SERVER_ROUTES = ["auth", "me", "progress", "rooms", "parties", "matches", "ranking", "ws"];

const nextConfig: NextConfig = {
  // CLAUDE.md already guides agents; otherwise `next dev` regenerates AGENTS.md.
  agentRules: false,
  // wawa-vfx carries its tuning panel along, half the match's weight in vendor code, for a debug mode never used here.
  turbopack: { resolveAlias: { leva: "./src/lib/noLeva.ts" } },
  // Phones on the home network open the dev server by IP (party mode controller).
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
  rewrites: async () =>
    SERVER
      ? SERVER_ROUTES.flatMap((route) => [
          { source: `/${route}`, destination: `${SERVER}/${route}` },
          { source: `/${route}/:path*`, destination: `${SERVER}/${route}/:path*` },
        ])
      : [],
};

export default nextConfig;
