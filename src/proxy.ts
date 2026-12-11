import { NextResponse, type NextRequest } from "next/server";

// CORS for the store app. The Capacitor shell loads the UI from its own origin
// (Android: https://localhost, iOS: capacitor://localhost) and calls this server's /api over HTTPS.
// Only those origins get CORS headers; the website itself is same-origin and needs none.
// No cookies or credentials are used, and the CoinGecko key stays on this server.
const APP_ORIGINS = new Set(["https://localhost", "http://localhost", "capacitor://localhost", "ionic://localhost"]);

export function proxy(req: NextRequest) {
  const origin = req.headers.get("origin");
  const allowed = origin && APP_ORIGINS.has(origin);
  const cors: Record<string, string> = allowed
    ? {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "content-type",
        "Access-Control-Max-Age": "86400",
        Vary: "Origin",
      }
    : {};
  if (req.method === "OPTIONS") return new NextResponse(null, { status: 204, headers: cors });
  const res = NextResponse.next();
  for (const [k, v] of Object.entries(cors)) res.headers.set(k, v);
  return res;
}

export const config = { matcher: "/api/:path*" };
