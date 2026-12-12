// The id of the build that made this page (owner, 2026-12-12: "Yes, fix it": an open tab should reload
// itself after a new deploy, so nobody sees stale-chunk errors). Set once in next.config.ts and inlined
// at build time, so the page and /api/version agree only when they come from the same deploy.
export const BUILD_ID = process.env.NEXT_PUBLIC_BUILD_ID ?? "dev";
