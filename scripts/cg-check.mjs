// Checks the CoinGecko setup with one real market request.
// Run: npm run cg:check   (reads .env.local if it exists)
// Prints the plan and the result. Never prints the key.

const key = process.env.COINGECKO_API_KEY?.trim();
const plan = key ? (process.env.COINGECKO_API_PLAN ?? "pro").trim().toLowerCase() : "public";
if (!["pro", "demo", "public"].includes(plan)) {
  console.error('COINGECKO_API_PLAN must be "pro" or "demo".');
  process.exit(1);
}
const base = plan === "pro" ? "https://pro-api.coingecko.com/api/v3" : "https://api.coingecko.com/api/v3";
const headers = { accept: "application/json" };
if (key) headers[plan === "pro" ? "x-cg-pro-api-key" : "x-cg-demo-api-key"] = key;

console.log(`Key present: ${key ? "yes" : "no (keyless public API)"}`);
console.log(`Plan: ${plan}  Base: ${base}`);

const url = `${base}/coins/markets?vs_currency=usd&ids=solana,bitcoin,ethereum&sparkline=false`;
const t0 = Date.now();
const res = await fetch(url, { headers, signal: AbortSignal.timeout(10_000) });
const ms = Date.now() - t0;
console.log(`HTTP ${res.status} in ${ms} ms`);
if (!res.ok) {
  console.error("Request failed. Check COINGECKO_API_KEY and COINGECKO_API_PLAN.");
  process.exit(1);
}
const rows = await res.json();
for (const r of rows) {
  const ch = r.price_change_percentage_24h?.toFixed(2);
  console.log(`  ${r.symbol.toUpperCase().padEnd(4)} $${r.current_price}  24h ${ch}%  updated ${r.last_updated}`);
}
