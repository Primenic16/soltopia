import type { NextConfig } from "next";

// SOLTOPIA_TARGET=mobile builds the store app (Capacitor): a static export into out/ with no server code.
// pageExtensions ["tsx"] leaves out every .ts route (src/app/api/**/route.ts, manifest.ts, proxy.ts),
// so the CoinGecko key and the API code can never end up inside the app bundle.
// The app then calls the hosted API through NEXT_PUBLIC_API_BASE (src/lib/api.ts).
const mobile = process.env.SOLTOPIA_TARGET === "mobile";
// SOLTOPIA_TARGET=cloudflare is the hosted API + website on Cloudflare Workers (npm run cf:build, OpenNext).
// A Worker has no disk, so lessons load from a bundle generated at build time (load.worker.ts).
const cloudflare = process.env.SOLTOPIA_TARGET === "cloudflare";

const nextConfig: NextConfig = {
  /* config options here */
  // Cache Components can't be used with a static export (Next 16), so the store build turns them off.
  cacheComponents: !mobile,
  partialPrefetching: !mobile,
  ...(mobile
    ? {
        output: "export",
        // Own folder, so a store build never touches .next (a running `next start` reads it).
        distDir: "out-mobile",
        pageExtensions: ["tsx"],
        trailingSlash: true,
        images: { unoptimized: true },
      }
    : {}),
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
