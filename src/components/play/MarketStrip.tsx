"use client";
// The live CoinGecko strip at the very top of Home (owner 2026-12-12: "on the homepage, CoinGecko needs
// to be at the top"). Real numbers from CoinGecko only, through our cached /api/billboard. If they
// don't load we say so; we never fill in a number.
// It's a data credit, not a sponsorship: CoinGecko hasn't agreed to sponsor anything.
// Past-24h facts only: no predictions, no "good time to buy".
//
// Built to grow into "CoinGecko powers the island" (not approved yet): every tile is one entry in
// TILES below, so a trending coin or a Solana harbour tile is a new entry, not a new layout.
import Link from "next/link";
import { useEffect, useState } from "react";
import { ago, type Billboard } from "@/lib/market/billboard";
import { ARNOLD } from "@/content/arnold";
import { ArtSlot } from "@/components/ui";
import { Sheet } from "@/components/Sheet";
import { CoinGeckoCredit } from "./CoinGecko";
import { useBillboard } from "./ArnoldScreens";

type Tile = { key: string; label: string; value: string; change: string | null; dir: "up" | "down" | "flat"; big?: boolean; note?: string };

function tiles(b: Billboard): Tile[] {
  const coin = (id: string, label: string): Tile | null => {
    const it = b.items.find((i) => i.id === id);
    return it ? { key: id, label, value: it.price, change: it.change, dir: it.dir } : null;
  };
  const m = b.market;
  return [
    m ? { key: "cap", label: "Whole crypto market", value: m.cap, change: m.capChange, dir: m.capDir, big: true, note: "24h" } : null,
    coin("bitcoin", "Bitcoin"),
    coin("solana", "Solana"),
    m?.btcDominance ? { key: "dom", label: "BTC share", value: m.btcDominance, change: null, dir: "flat" as const, note: "of the market" } : null,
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

      {load.status === "ready" && (
        <button type="button" className="mstrip__body" onClick={() => setOpen(true)} aria-haspopup="dialog">
          <span className="mstrip__grid">
            {tiles(load.data).map((t) => (
              <span key={t.key} className={`mstrip__tile mstrip__tile--${t.key} is-${t.dir}${t.big ? " is-big" : ""}`}>
                <span className="mstrip__label">{t.label}</span>
                <b className="mstrip__value">{t.value}</b>
                {t.change ? (
                  <span className="mstrip__change">
                    <span aria-hidden>{t.dir === "up" ? "▲" : t.dir === "down" ? "▼" : "●"}</span> {t.change}
                    {t.note && <small> {t.note}</small>}
                  </span>
                ) : (
                  t.note && <span className="mstrip__change mstrip__change--note">{t.note}</span>
                )}
              </span>
            ))}
          </span>
          <span className="mstrip__foot">
            <span>Updated {ago(load.data.fetchedAt, now)}</span>
            <span className="mstrip__what">What do these mean? ›</span>
          </span>
        </button>
      )}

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
              <dt>Bitcoin and Solana</dt>
              <dd>The price of one coin in US dollars, and how much it moved in the last 24 hours.</dd>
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
