// OpenNext adapter: runs this Next app (website + /api) on Cloudflare Workers, free plan.
// Cache: Workers KV (free plan, no payment method needed; R2 would need one). It holds the prebuilt
// pages and the "use cache" market data (Cache Components). See docs/STORE_RELEASE.md.
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";

export default defineCloudflareConfig({
  incrementalCache: kvIncrementalCache,
});
