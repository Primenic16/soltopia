"use client";
// The linked coin's price chart on a character's sheet (owner 2026-12-13: "if i click on amara, it shows the btc
// chart, as a side pop-up, powered by coingecko, and the user decides if they buy or not"). Real CoinGecko candles
// from our cached /api/market/ohlc, drawn as a simple line of closes. 24h matches the strength rule; 7 days gives
// the bigger picture. A record of the past, not a forecast.
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Candle } from "@/lib/market/candles";

type Range = 1 | 7;
const W = 320;
const H = 120;
const PAD = 6;

export function CoinChart({ coinId, symbol, name }: { coinId: string; symbol: string; name: string }) {
  const [days, setDays] = useState<Range>(1);
  const [data, setData] = useState<{ key: string; candles: Candle[] | null; at?: string } | null>(null);
  const key = `${coinId}:${days}`;
  useEffect(() => {
    let live = true;
    fetch(api(`/api/market/ohlc?id=${encodeURIComponent(coinId)}&days=${days}`))
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
      .then((j: { candles?: Candle[]; fetchedAt?: string } | null) => {
        if (live) setData({ key, candles: j?.candles?.length ? j.candles : null, at: j?.fetchedAt });
      });
    return () => {
      live = false;
    };
  }, [coinId, days, key]);

  const ready = data?.key === key;
  const c = ready ? data.candles : null;
  let body: React.ReactNode;
  if (!ready) body = <div className="coinchart__empty">Loading the chart…</div>;
  else if (!c || c.length < 2) body = <div className="coinchart__empty">Chart unavailable right now.</div>;
  else {
    const closes = c.map((k) => k.c);
    const lo = Math.min(...c.map((k) => k.l));
    const hi = Math.max(...c.map((k) => k.h));
    const span = hi - lo || hi * 0.001 || 1;
    const x = (i: number) => PAD + (i / (closes.length - 1)) * (W - 2 * PAD);
    const y = (v: number) => PAD + (1 - (v - lo) / span) * (H - 2 * PAD);
    const pts = closes.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
    const first = c[0].o;
    const last = closes[closes.length - 1];
    const ch = ((last - first) / first) * 100;
    const up = ch >= 0;
    const col = up ? "#0e9a5f" : "#d63d62";
    body = (
      <>
        {/* 24h: the official 24-hour change sits right above (strength line), so only the price here; the candles
            don't start exactly 24 hours ago and would show a slightly different %. */}
        <p className={`coinchart__head ${days === 7 ? (up ? "is-up" : "is-down") : ""}`}>
          <b>{usd(last)}</b>
          {days === 7 && (
            <>
              {up ? " ▲ +" : " ▼ "}
              {ch.toFixed(1)}% <span>over 7 days</span>
            </>
          )}
        </p>
        <svg className="coinchart__svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${name} price, last ${days === 1 ? "24 hours" : "7 days"}: ${up ? "up" : "down"} ${Math.abs(ch).toFixed(1)}%`}>
          <defs>
            <linearGradient id={`cc-${coinId}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor={col} stopOpacity="0.25" />
              <stop offset="1" stopColor={col} stopOpacity="0" />
            </linearGradient>
          </defs>
          <line x1={PAD} x2={W - PAD} y1={y(first)} y2={y(first)} className="coinchart__base" />
          <polygon points={`${x(0)},${H - PAD} ${pts} ${x(closes.length - 1)},${H - PAD}`} fill={`url(#cc-${coinId})`} />
          <polyline points={pts} fill="none" stroke={col} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
        </svg>
        <p className="coinchart__range">
          <span>Low {usd(lo)}</span>
          <span>High {usd(hi)}</span>
        </p>
      </>
    );
  }

  return (
    <div className="coinchart">
      <div className="coinchart__top">
        <b className="coinchart__title">{symbol} chart</b>
        <div className="coinchart__tabs" role="tablist" aria-label="Chart range">
          {([1, 7] as const).map((d) => (
            <button key={d} type="button" role="tab" aria-selected={days === d} className={days === d ? "is-on" : ""} onClick={() => setDays(d)}>
              {d === 1 ? "24h" : "7 days"}
            </button>
          ))}
        </div>
      </div>
      {body}
      <p className="coinchart__src">
        Powered by CoinGecko{ready && data.at ? ` · ${new Date(data.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : ""} · the past, not a forecast
      </p>
    </div>
  );
}

function usd(v: number): string {
  const d = v >= 1000 ? 0 : v >= 1 ? 2 : v >= 0.01 ? 4 : 6;
  return `$${v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d })}`;
}
