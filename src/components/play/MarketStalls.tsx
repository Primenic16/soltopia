"use client";
// Market stalls on Home (owner 2026-12-12, "CoinGecko powers the island", small version): one little
// stall per featured coin (BTC, SOL, ETH, BNB, HYPE; owner's list, lib/market/featured.ts), live from CoinGecko /coins/markets through our cached
// /api/billboard (the same single call as the strip). Code-drawn stalls, CoinGecko's own coin images.
// Past-24h facts only: no buy/sell wording, no predictions.
import Link from "next/link";
import { useState } from "react";
import type { Stall } from "@/lib/market/billboard";
import { LiveSource } from "./LiveSource";
import { useBillboard } from "./ArnoldScreens";

function CoinFace({ s }: { s: Stall }) {
  const [broken, setBroken] = useState(false);
  if (!s.image || broken) return <span className="stall__coin stall__coin--txt" aria-hidden>{s.symbol.slice(0, 3)}</span>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="stall__coin" src={s.image} alt="" width={32} height={32} loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} />;
}

/** Price vs market cap, in one line, with this coin's real numbers. */
export function stallLine(s: Stall): string {
  return `One ${s.name} costs ${s.price}; its market cap (${s.cap}) is that price times every ${s.symbol} out there, so it shows how big ${s.name} is, not how pricey one coin is.`;
}

export function MarketStalls() {
  const { load } = useBillboard();
  const [open, setOpen] = useState<string | null>(null);
  if (load.status !== "ready" || !load.data.stalls?.length) return null; // no stand-ins: no data, no stalls
  const stalls = load.data.stalls;
  const at = load.data.stallsAt ?? load.data.fetchedAt;
  const cur = stalls.find((s) => s.id === open) ?? null;

  return (
    <section className="stalls" aria-label="Island market: featured coins, live from CoinGecko">
      <div className="stalls__head">
        <h2>Island market</h2>
        <p>Bitcoin, Solana, ETH, BNB and HYPE · last 24h</p>
      </div>
      <ul className="stalls__row">
        {stalls.map((s, i) => (
          <li key={s.id}>
            <button type="button" className={`stall is-${s.dir}${open === s.id ? " is-open" : ""}`} style={{ ["--awning" as string]: AWNINGS[i % AWNINGS.length] }} onClick={() => setOpen(open === s.id ? null : s.id)} aria-expanded={open === s.id} aria-controls="stall-info">
              <span className="stall__awning" aria-hidden />
              <span className="stall__counter">
                <CoinFace s={s} />
                <b className="stall__sym">{s.symbol}</b>
                <span className="stall__price">{s.price}</span>
              </span>
              <span className="stall__flag">
                <span aria-hidden>{s.dir === "up" ? "▲" : s.dir === "down" ? "▼" : "●"}</span> {s.change ?? "–"}
                <span className="sr-only"> in 24 hours</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {cur && (
        <div className="stalls__info" id="stall-info" role="region" aria-label={`${cur.name}: price and market cap`}>
          <p>
            <b>{cur.name}:</b>{" "}
            <LiveSource endpoint="/coins/markets" fetchedAt={at}>
              {stallLine(cur)}
            </LiveSource>
          </p>
          <div className="stalls__actions">
            <Link className="ui-btn ui-btn--mint" href="/play/desk">
              Arnold&apos;s Desk: today&apos;s question
            </Link>
            <button type="button" className="stalls__close" onClick={() => setOpen(null)}>
              Close
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

const AWNINGS = ["#ff6b8b", "#c9a6ff", "#9945ff", "#ffc94d", "#14f195", "#f2a91e"];
