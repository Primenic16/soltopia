"use client";
// The live CoinGecko strip at the very top of Home (owner 2026-12-12: "on the homepage, CoinGecko needs
// to be at the top"). Real numbers from CoinGecko only, through our cached /api/billboard. If they
// don't load we say so; we never fill in a number.
// It's a data credit, not a sponsorship: CoinGecko hasn't agreed to sponsor anything.
// Past-24h facts only: no predictions, no "good time to buy".
//
// "CoinGecko powers the island", small version (owner 2026-12-12). Every number can be tapped for its
// source (LiveSource). The big tile is a plain number tile: its weather picture was removed (owner
// 2026-12-13: not in the overall theme; archived in docs/legacy/market_weather_sky.md). Arnold's one-line
// weather text under the tiles stays (lib/market/weather.ts). Each tile is one entry in tiles(), so a new
// tile is a new entry, not a new layout.
import Link from "next/link";
import { useEffect, useState } from "react";
import { ago, type Billboard } from "@/lib/market/billboard";
import { marketWeather, weatherLine } from "@/lib/market/weather";
import { LiveSource } from "./LiveSource";
import { ARNOLD } from "@/content/arnold";
import { ArtSlot } from "@/components/ui";
import { Sheet } from "@/components/Sheet";
import { CoinGeckoCredit } from "./CoinGecko";
import { useBillboard } from "./ArnoldScreens";

type Tile = { key: string; label: string; value: string; change: string | null; dir: "up" | "down" | "flat"; size: "big" | "hero" | "small"; note?: string; endpoint: string; at: string };

// Owner 2026-12-12: "emphasis is on bitcoin and solana, emphasize on eth, bnb, hype too".
const HERO = [["bitcoin", "Bitcoin"], ["solana", "Solana"]] as const;
const SMALL = [["ethereum", "ETH"], ["binancecoin", "BNB"], ["hyperliquid", "HYPE"]] as const;

function tiles(b: Billboard): Tile[] {
  const at = b.stallsAt ?? b.fetchedAt;
  const coin = (id: string, label: string, size: Tile["size"]): Tile | null => {
    const it = b.stalls?.find((i) => i.id === id);
    return it ? { key: id, label, value: it.price, change: it.change, dir: it.dir, size, endpoint: "/coins/markets", at } : null;
  };
  const m = b.market;
  return [
    m ? { key: "cap", label: "Whole crypto market", value: m.cap, change: m.capChange, dir: m.capDir, size: "big" as const, note: "24h", endpoint: "/global", at: b.marketAt ?? b.fetchedAt } : null,
    ...HERO.map(([id, l]) => coin(id, l, "hero")),
    ...SMALL.map(([id, l]) => coin(id, l, "small")),
  ].filter((t): t is Tile => t !== null);
}

/**
 * `compact`: one line until tapped (owner 2026-12-13: newcomers "not feel overwhelmed", returning players see
 * Continue first). "phone" = one line on phones only; desktop has room for the full board. The body only
 * renders after the client fetch, so server and client never disagree about it.
 */
export function MarketStrip({ compact = false }: { compact?: boolean | "phone" } = {}) {
  const { load, retry } = useBillboard();
  const [open, setOpen] = useState(false);
  const [more, setMore] = useState(() => !(compact === true || (compact === "phone" && typeof window !== "undefined" && window.matchMedia("(max-width: 899px)").matches)));
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  return (
    <section className="mstrip" aria-label="Live crypto market, powered by CoinGecko">
      <div className="mstrip__top">
        <span className="mstrip__live" aria-hidden />
        <span className="mstrip__title">Live market</span>
        <CoinGeckoCredit lead="· Powered by" />
      </div>

      {load.status === "loading" && <div className="mstrip__grid mstrip__grid--wait" aria-busy="true" aria-label="Loading live market numbers" />}

      {load.status === "error" && (
        <p className="mstrip__msg" role="alert">
          No signal from CoinGecko right now. We never make numbers up.{" "}
          <button type="button" onClick={() => void retry()}>
            Try again
          </button>
        </p>
      )}

      {load.status === "ready" && (() => {
        const weather = marketWeather(load.data.market?.capChangePct);
        const line = weatherLine(load.data.market?.capChangePct);
        const m = load.data.market;
        const fg = m?.fearGreed;
        const marketAt = load.data.marketAt ?? load.data.fetchedAt;
        const coins = tiles(load.data).filter((t) => t.key !== "cap");
        const arrow = (d: Tile["dir"]) => (d === "up" ? "▲" : d === "down" ? "▼" : "●");
        if (!more)
          return (
            <button type="button" className="mstrip__peek" onClick={() => setMore(true)} aria-expanded={false}>
              {m && (
                <span className={`mstrip__peek-stat is-${m.capDir}`}>
                  Whole market <b>{m.cap}</b>
                  {m.capChange && <span className="mstrip__peek-chg"> {arrow(m.capDir)} {m.capChange}</span>}
                </span>
              )}
              {fg && <span className="mstrip__peek-stat">Mood <b>{fg.value}</b> {fg.label}</span>}
              <span className="mstrip__peek-more">Live prices ›</span>
            </button>
          );
        return (
          <div className="mstrip__body" data-weather={weather ?? undefined}>
            <span className="mstrip__head">
              {m && (
                <span className={`mstrip__stat is-${m.capDir}`}>
                  <span className="mstrip__label">Whole crypto market</span>
                  <LiveSource endpoint="/global" fetchedAt={marketAt} className="mstrip__value"><b>{m.cap}</b></LiveSource>
                  <span className="mstrip__change">
                    {m.capChange && <><span aria-hidden>{arrow(m.capDir)}</span> {m.capChange} <small>24h</small></>}
                    {m.btcDominance && <small> · BTC share <LiveSource endpoint="/global" fetchedAt={marketAt}><b>{m.btcDominance}</b></LiveSource></small>}
                  </span>
                </span>
              )}
              {fg && (
                <span className="mstrip__stat mstrip__fg" style={{ "--fg": fg.value } as React.CSSProperties}>
                  <span className="mstrip__label">Fear &amp; Greed</span>
                  <span className="mstrip__fg-row">
                    <LiveSource endpoint="/global" fetchedAt={marketAt} className="mstrip__value"><b>{fg.value}</b></LiveSource>
                    <span className="mstrip__fg-word">{fg.label}</span>
                  </span>
                  <span className="mstrip__fg-bar" role="img" aria-label={`Fear and Greed index ${fg.value} out of 100: ${fg.label}`}><i /></span>
                </span>
              )}
            </span>
            <span className="mstrip__coins">
              {coins.map((t) => (
                <span key={t.key} className={`mstrip__coin is-${t.dir}`}>
                  <span className="mstrip__label">{t.label}</span>
                  <LiveSource endpoint={t.endpoint} fetchedAt={t.at} className="mstrip__value"><b>{t.value}</b></LiveSource>
                  {t.change && <span className="mstrip__change"><span aria-hidden>{arrow(t.dir)}</span> {t.change}</span>}
                </span>
              ))}
            </span>
            {line && (
              <p className="mstrip__weather">
                <ArtSlot id={ARNOLD.art} className="mstrip__gecko" decorative />
                <span>
                  <b>Arnold:</b>{" "}
                  <LiveSource endpoint="/global" fetchedAt={marketAt}>
                    {line}
                  </LiveSource>
                </span>
              </p>
            )}
            <span className="mstrip__foot">
              <span>Updated {ago(load.data.fetchedAt, now)} · tap any number</span>
              <button type="button" className="mstrip__what" onClick={() => setOpen(true)} aria-haspopup="dialog">
                What do these mean? ›
              </button>
            </span>
          </div>
        );
      })()}

      {open && (
        <Sheet label="What the live market numbers mean" onClose={() => setOpen(false)}>
          <div className="mstrip-sheet">
            <div className="mstrip-sheet__head">
              <ArtSlot id={ARNOLD.art} className="mstrip-sheet__gecko" alt="Arnold the gecko" />
              <p>
                <b>Arnold</b>
                These numbers come live from CoinGecko, refreshed every couple of minutes. I read them, I never guess them.
              </p>
            </div>
            <dl className="mstrip-sheet__list">
              <dt>Whole crypto market</dt>
              <dd>Every coin CoinGecko tracks, valued together (its market cap). The % is how much that total changed in the last 24 hours.</dd>
              <dt>Bitcoin, Solana, ETH, BNB and HYPE</dt>
              <dd>The price of one coin in US dollars, and how much it moved in the last 24 hours. HYPE is Hyperliquid&apos;s coin.</dd>
              <dt>The weather</dt>
              <dd>Arnold&apos;s line under the numbers says what the whole market did in the last 24 hours: sunny when it&apos;s up 1% or more, rainy when it&apos;s down 1% or more, cloudy in between. It describes yesterday; it isn&apos;t a forecast.</dd>
              <dt>Fear &amp; Greed</dt>
              <dd>CoinGecko&apos;s own mood score for the whole market, from 0 (extreme fear) to 100 (extreme greed). It describes how people feel right now; it doesn&apos;t say what prices will do.</dd>
              <dt>BTC share</dt>
              <dd>How much of the whole market is Bitcoin. Crypto people call it &ldquo;Bitcoin dominance&rdquo;.</dd>
            </dl>
            <p className="mstrip-sheet__note">Green means up over the last 24 hours, red means down. It says nothing about tomorrow, and it&apos;s never a tip to buy or sell.</p>
            <div className="mstrip-sheet__actions">
              <Link className="ui-btn ui-btn--mint" href="/play/desk">
                Arnold&apos;s Desk: today&apos;s question
              </Link>
              <button type="button" className="ui-btn ui-btn--ghost" onClick={() => setOpen(false)}>
                Close
              </button>
            </div>
          </div>
        </Sheet>
      )}
    </section>
  );
}
