import "server-only";

/**
 * CoinGecko settings, read on the server from environment variables only.
 *
 *   COINGECKO_API_KEY   the key (put it in .env.local, never in code or Git)
 *   COINGECKO_API_PLAN  "pro" (paid plans, e.g. Analyst) or "demo" (free demo key).
 *                       Defaults to "pro". With no key at all we fall back to the
 *                       keyless public API, which is heavily rate limited.
 *
 * The key never leaves this module except as a request header to CoinGecko.
 * Nothing here is safe to import from a client component, and "server-only"
 * makes the build fail if someone tries.
 */

export type CoinGeckoPlan = "pro" | "demo" | "public";

type Resolved = {
  plan: CoinGeckoPlan;
  baseUrl: string;
  headers: Record<string, string>;
};

const BASE: Record<CoinGeckoPlan, string> = {
  pro: "https://pro-api.coingecko.com/api/v3",
  demo: "https://api.coingecko.com/api/v3",
  public: "https://api.coingecko.com/api/v3",
};

export function coinGeckoConfig(): Resolved {
  const key = process.env.COINGECKO_API_KEY?.trim();
  if (!key) {
    return { plan: "public", baseUrl: BASE.public, headers: { accept: "application/json" } };
  }
  const raw = (process.env.COINGECKO_API_PLAN ?? "pro").trim().toLowerCase();
  if (raw !== "pro" && raw !== "demo") {
    throw new Error('COINGECKO_API_PLAN must be "pro" or "demo".');
  }
  const plan = raw as "pro" | "demo";
  return {
    plan,
    baseUrl: BASE[plan],
    headers: {
      accept: "application/json",
      [plan === "pro" ? "x-cg-pro-api-key" : "x-cg-demo-api-key"]: key,
    },
  };
}

/** Safe to log or return: says which plan is active, never the key. */
export function coinGeckoPlan(): CoinGeckoPlan {
  return coinGeckoConfig().plan;
}
