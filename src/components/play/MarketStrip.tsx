"use client";
// The live CoinGecko strip at the very top of Home (owner 2026-12-12: "on the homepage, CoinGecko needs
// to be at the top"). Real numbers from CoinGecko only, through our cached /api/billboard. If they
// don't load we say so; we never fill in a number.
// It's a data credit, not a sponsorship: CoinGecko hasn't agreed to sponsor anything.
// Past-24h facts only: no predictions, no "good time to buy".
//
// "CoinGecko powers the island", small version (owner 2026-12-12): the big tile is a little island
// whose weather follows the whole market's last 24 hours (see lib/market/weather.ts), and every
// number can be tapped for its source (LiveSource). Each tile is one entry in tiles(), so a new
// tile is a new entry, not a new layout.
import Link from "next/link";
import { useEffect, useState } from "react";
import { ago, type Billboard } from "@/lib/market/billboard";
import { marketWeather, weatherLine, type Weather } from "@/lib/market/weather";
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

export function MarketStrip() {
  const { load, retry } = useBillboard();
  const [open, setOpen] = useState(false);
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
        return (
          <div className="mstrip__body" data-weather={weather ?? undefined}>
            <span className="mstrip__grid">
              {tiles(load.data).map((t) => (
                <span key={t.key} className={`mstrip__tile mstrip__tile--${t.key} is-${t.dir} is-${t.size}`}>
                  {t.size === "big" && weather && <Sky weather={weather} />}
                  <span className="mstrip__label">{t.label}</span>
                  <LiveSource endpoint={t.endpoint} fetchedAt={t.at} className="mstrip__value">
                    <b>{t.value}</b>
                  </LiveSource>
                  {t.change ? (
                    <span className="mstrip__change">
                      <span aria-hidden>{t.dir === "up" ? "▲" : t.dir === "down" ? "▼" : "●"}</span> {t.change}
                      {t.note && <small> {t.note}</small>}
                    </span>
                  ) : (
                    t.note && <span className="mstrip__change mstrip__change--note">{t.note}</span>
                  )}
                  {t.size === "big" && load.data.market?.btcDominance && (
                    <span className="mstrip__share">
                      BTC share{" "}
                      <LiveSource endpoint="/global" fetchedAt={t.at}>
                        <b>{load.data.market.btcDominance}</b>
                      </LiveSource>{" "}
                      of the market
                    </span>
                  )}
                </span>
              ))}
            </span>
            {line && (
              <p className="mstrip__weather">
                <ArtSlot id={ARNOLD.art} className="mstrip__gecko" decorative />
                <span>
                  <b>Arnold:</b>{" "}
                  <LiveSource endpoint="/global" fetchedAt={load.data.marketAt ?? load.data.fetchedAt}>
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
              <dd>The island&apos;s sky shows what the whole market did in the last 24 hours: sun when it&apos;s up 1% or more, rain when it&apos;s down 1% or more, clouds in between. It&apos;s a picture of yesterday, not a forecast.</dd>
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

/** The big tile's little island: sky, sea, a palm, and the weather drawn on top. Code only, no art file. */
export function Sky({ weather }: { weather: Weather }) {
  return (
    <svg className={`mstrip__sky is-${weather}`} viewBox="104 0 96 100" preserveAspectRatio="xMaxYMax meet" aria-hidden>
      {weather !== "rainy" && (
        <g className="mstrip__sun">
          <circle cx={weather === "sunny" ? 150 : 162} cy={weather === "sunny" ? 30 : 24} r={weather === "sunny" ? 14 : 11} />
          {weather === "sunny" && [0, 45, 90, 135, 180, 225, 270, 315].map((a) => <rect key={a} x="148.5" y="6" width="3" height="7" rx="1.5" transform={`rotate(${a} 150 30)`} />)}
        </g>
      )}
      {weather !== "sunny" && (
        <g className="mstrip__cloud">
          <path d="M118 46h44a10 10 0 0 0-3-19.6 14 14 0 0 0-26.6-2.6A11 11 0 0 0 118 46z" />
          {weather === "rainy" && <path d="M160 30h26a7 7 0 0 0-2-13.7 9.5 9.5 0 0 0-18-1.8A7.5 7.5 0 0 0 160 30z" />}
        </g>
      )}
      {weather === "rainy" && (
        <g className="mstrip__rain">
          {[124, 134, 144, 154, 166, 176].map((x, i) => (
            <line key={x} x1={x} y1="52" x2={x - 3} y2="60" style={{ animationDelay: `${i * 0.13}s` }} />
          ))}
        </g>
      )}
      <ellipse className="mstrip__sand" cx="168" cy="79" rx="26" ry="7" />
      <path className="mstrip__trunk" d="M170 78q-1-12 4-22" />
      <path className="mstrip__leaf" d="M174 56q-10-4-17 2q8-1 17-2zm0 0q9-6 17-1q-8 0-17 1zm0 0q-3-8 3-13q0 7-3 13z" />
    </svg>
  );
}
