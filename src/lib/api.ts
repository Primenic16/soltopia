// Where the app's own /api routes live.
// Web build: same origin, so the base is "" and nothing changes.
// Store build (Capacitor, static export): the UI ships inside the app and calls the hosted Next server
// over HTTPS, set at build time with NEXT_PUBLIC_API_BASE (e.g. https://soltopia.vercel.app).
// The CoinGecko key never leaves that server; the app only ever sees /api responses.
const BASE = (process.env.NEXT_PUBLIC_API_BASE ?? "").replace(/\/+$/, "");

export function api(path: string): string {
  return BASE + path;
}
