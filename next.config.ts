import type { NextConfig } from "next";

// SOLTOPIA_TARGET=mobile builds the store app (Capacitor): a static export into out/ with no server code.
// pageExtensions ["tsx"] leaves out every .ts route (src/app/api/**/route.ts, manifest.ts, proxy.ts),
// so the CoinGecko key and the API code can never end up inside the app bundle.
// The app then calls the hosted API through NEXT_PUBLIC_API_BASE (src/lib/api.ts).
const mobile = process.env.SOLTOPIA_TARGET === "mobile";
// SOLTOPIA_TARGET=cloudflare is the hosted API + website on Cloudflare Workers (npm run cf:build, OpenNext).
// A Worker has no disk, so lessons load from a bundle generated at build time (load.worker.ts).
const cloudflare = process.env.SOLTOPIA_TARGET === "cloudflare";
// Dev-only pages (src/app/play/dev/**/page.dev.tsx) exist only under `next dev`: production builds (web,
// Cloudflare and store) don't build them at all, so they 404 live and cost no cache writes (owner, 2026-12-12).
const devPages = process.env.NODE_ENV === "development";

// One id per build (owner, 2026-12-12: open tabs reload themselves after a new deploy). Next uses it for
// its own version-skew check (deploymentId: ?dpl= on assets, hard reload on a mismatched navigation),
// and it is inlined as NEXT_PUBLIC_BUILD_ID for /api/version and src/components/DeployWatch.tsx.
// Set NEXT_DEPLOYMENT_ID to pin it (e.g. the git sha); otherwise every build gets a fresh one.
// The config is loaded again in build workers, so the id is computed once and handed down through the
// environment (workers inherit it); otherwise each worker would make its own.
// The store build must not get a deployment id: Next puts it on every asset (?dpl=) and its router
// hard-reloads when the static WebView server doesn't echo it back, which looped the app on /play/.
const BUILD_ID = mobile
  ? `b${Date.now().toString(36)}`
  : (process.env.NEXT_DEPLOYMENT_ID ||= `b${Date.now().toString(36)}`);
if (mobile) delete process.env.NEXT_DEPLOYMENT_ID;

const nextConfig: NextConfig = {
  // The store app ships its files inside the APK, so it has no deploys to tell apart: no ?dpl= on its assets.
  ...(mobile ? {} : { deploymentId: BUILD_ID }),
  env: { NEXT_PUBLIC_BUILD_ID: BUILD_ID },
  // Dev only: let the owner's phone on the home Wi-Fi load the dev server (its IP changes).
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "*.local"],
  // Cache Components can't be used with a static export (Next 16), so the store build turns them off.
  pageExtensions: mobile ? ["tsx"] : devPages ? ["dev.tsx", "tsx", "ts", "jsx", "js"] : ["tsx", "ts", "jsx", "js"],
  cacheComponents: !mobile,
  partialPrefetching: !mobile,
  ...(mobile
    ? {
        output: "export",
        // Own folder, so a store build never touches .next (a running `next start` reads it).
        distDir: "out-mobile",
        trailingSlash: true,
        images: { unoptimized: true },
      }
    : {
        // A static export has no redirects, so the store build leaves them out.
        async redirects() {
          // soltopia.live (owner's domain, 2026-12-14): www goes to the apex, its root straight to the game.
          // "/" -> /play is src/app/page.tsx.
          const www = [{ type: "host" as const, value: "www.soltopia.live" }];
          return [
            { source: "/", has: www, destination: "https://soltopia.live/play", permanent: true },
            { source: "/:path+", has: www, destination: "https://soltopia.live/:path+", permanent: true },
            // Old /play/home links (Home moved to /play on 2026-12-10). A config redirect, not a page that calls
            // redirect(): that page tripped the dev "instant" check and showed "1 Issue" on every load.
            { source: "/play/home", destination: "/play", permanent: false },
          ];
        },
      }),
  turbopack: {
    ...(mobile ? { resolveAlias: { "@/lib/campaign/load": "./src/lib/campaign/load.static.ts" } } : {}),
    ...(cloudflare ? { resolveAlias: { "@/lib/campaign/load": "./src/lib/campaign/load.worker.ts" } } : {}),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
