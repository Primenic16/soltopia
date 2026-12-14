import type { NextConfig } from "next";

// One id per build (owner, 2026-12-12: open tabs reload themselves after a new deploy). Next uses it for
// its own version-skew check (deploymentId: ?dpl= on assets, hard reload on a mismatched navigation),
// and it is inlined as NEXT_PUBLIC_BUILD_ID for /api/version and src/components/DeployWatch.tsx.
// Set NEXT_DEPLOYMENT_ID to pin it (e.g. the git sha); otherwise every build gets a fresh one.
// The config is loaded again in build workers, so the id is computed once and handed down through the
// environment (workers inherit it); otherwise each worker would make its own.
const BUILD_ID = (process.env.NEXT_DEPLOYMENT_ID ||= `b${Date.now().toString(36)}`);

const nextConfig: NextConfig = {
  deploymentId: BUILD_ID,
  env: { NEXT_PUBLIC_BUILD_ID: BUILD_ID },
  // Dev only: let the owner's phone on the home Wi-Fi load the dev server (its IP changes).
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "*.local"],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
