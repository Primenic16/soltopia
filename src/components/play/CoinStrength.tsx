"use client";
// Character coins on screen (content/charCoins.ts): the coin's logo and ticker, and today's strength from its last
// 7 days. Data comes from our /api/coins (one shared, cached CoinGecko call), never from CoinGecko directly.
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { strengthOf, strengthPct, type CoinWeek, type Strength } from "@/content/charCoins";

let cache: { at: number; week: CoinWeek | null } | null = null;
let inflight: Promise<CoinWeek | null> | null = null;
const TTL = 5 * 60 * 1000;

function loadWeek(): Promise<CoinWeek | null> {
  if (cache && Date.now() - cache.at < TTL) return Promise.resolve(cache.week);
  inflight ??= fetch(api("/api/coins"))
    .then((r) => (r.ok ? (r.json() as Promise<CoinWeek>) : null))
    .catch(() => null)
    .then((week) => {
      cache = { at: Date.now(), week };
      inflight = null;
      return week;
    });
  return inflight;
}

/** The coins' week: undefined while loading, null if the data couldn't be read. */
export function useCoinWeek(): CoinWeek | null | undefined {
  const [week, setWeek] = useState<CoinWeek | null | undefined>(cache?.week);
  useEffect(() => {
    let live = true;
    loadWeek().then((w) => live && setWeek(w));
    return () => {
      live = false;
    };
  }, []);
  return week;
}

/** A character's strength now; 100% (unavailable) while the data loads or if it fails. */
export function useStrength(charId: string | undefined | null): Strength {
  const week = useCoinWeek();
  return strengthOf(charId, week ?? null, new Date());
}

/** The coin's logo and ticker. Falls back to the ticker alone if the logo can't load. */
export function CoinBadge({ s, className }: { s: Strength; className?: string }) {
  const [broken, setBroken] = useState(false);
  if (!s.coin) return null;
  return (
    <span className={`coinbadge${className ? ` ${className}` : ""}`} title={`Linked to ${s.coin.name}`}>
      {s.image && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={s.image} alt="" width={16} height={16} loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
      ) : null}
      <b>{s.coin.symbol}</b>
    </span>
  );
}

/** "Strength today: 112% (BTC +12% this week · CoinGecko · 14:05)", with an up or down arrow. */
export function StrengthLine({ s }: { s: Strength }) {
  if (!s.coin) return null;
  if (s.state === "stable")
    return (
      <p className="strength strength--stable">
        <b>Strength today: 100%</b>
        <span>Linked to USDC, a stablecoin. Stable, so always 100%: safe, but never grows.</span>
      </p>
    );
  if (s.state === "unavailable")
    return (
      <p className="strength strength--off">
        <b>Strength today: 100%</b>
        <span>{s.coin.symbol} · market data unavailable</span>
      </p>
    );
  const up = (s.d7 ?? 0) >= 0;
  const time = s.fetchedAt ? new Date(s.fetchedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
  return (
    <p className={`strength ${up ? "is-up" : "is-down"}`}>
      <b>
        Strength today: {strengthPct(s)} <i aria-hidden>{up ? "▲" : "▼"}</i>
      </b>
      <span>
        ({s.coin.symbol} {up ? "+" : ""}
        {(s.d7 ?? 0).toFixed(0)}% this week · CoinGecko · {time})
      </span>
    </p>
  );
}

/** "105% ▲" in the coin's colour, "100%" for a stablecoin, "100%" greyed when the data is unavailable. */
export function StrengthValue({ s }: { s: Strength }) {
  if (!s.coin) return null;
  const up = (s.d7 ?? 0) >= 0;
  const cls = s.state === "live" ? (up ? "is-up" : "is-down") : s.state === "stable" ? "is-flat" : "is-off";
  return (
    <span className={`strength-val ${cls}`} title={s.state === "unavailable" ? "Market data unavailable" : undefined}>
      {strengthPct(s)}
      {s.state === "live" && <i aria-hidden>{up ? " ▲" : " ▼"}</i>}
    </span>
  );
}

/** One short line under the stats: where the strength comes from. */
export function strengthNote(s: Strength): string {
  if (!s.coin) return "";
  if (s.state === "stable") return "USDC is a stablecoin: always 100%. Safe, but never grows.";
  if (s.state === "unavailable") return `${s.coin.symbol} · market data unavailable, so 100% for now.`;
  const time = s.fetchedAt ? new Date(s.fetchedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
  return `${s.coin.symbol} ${(s.d7 ?? 0) >= 0 ? "+" : ""}${(s.d7 ?? 0).toFixed(0)}% this week · CoinGecko · ${time}`;
}
