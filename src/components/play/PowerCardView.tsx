"use client";
// One renderer for every character power card (content/powers.ts → /api/power). Real CoinGecko numbers only,
// labelled with the time they were fetched. The card's own warning (Mateo, Leila, Sofia...) is always shown.
import { useEffect, useState } from "react";
import type { Power, PowerCard } from "@/content/powers";
import { fetchPower } from "@/lib/arenaPowers";
export { fetchPower };

/** The card for a power on a coin; `null` while loading or when CoinGecko can't be reached. */
export function usePowerCard(power: Power | undefined, coin: string, on = true) {
  const [s, setS] = useState<{ key: string; card: PowerCard | null; failed: boolean } | null>(null);
  const key = power && on ? `${power.kind}|${coin}` : "";
  useEffect(() => {
    if (!key || !power) return;
    let live = true;
    fetchPower(power.kind, coin).then((card) => live && setS({ key, card, failed: !card }));
    return () => {
      live = false;
    };
  }, [key, power, coin]);
  const mine = s?.key === key ? s : null;
  return { card: mine?.card ?? null, loading: !!key && !mine, failed: !!mine?.failed };
}

const time = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

/** `strip`: the in-fight version, one line per fact, at most 3 rows, no sub-labels. */
export function PowerCardView({ card, power, compact, strip }: { card: PowerCard; power?: Power; compact?: boolean; strip?: boolean }) {
  const max = strip ? 3 : compact ? 5 : 8;
  return (
    <div className={`powercard${compact ? " powercard--compact" : ""}${strip ? " powercard--strip" : ""}`}>
      <p className="powercard__src">Live · CoinGecko · {time(card.fetchedAt)}</p>
      <b className="powercard__title">{card.title}</b>
      {card.checklist && (
        <ol className="powercard__check">
          {card.checklist.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ol>
      )}
      {card.rows && (
        <dl className="powercard__rows">
          {card.rows.slice(0, strip ? 4 : undefined).map((r) => (
            <div key={r.label}>
              <dt>{r.label}</dt>
              <dd className={r.tone ? `is-${r.tone}` : undefined}>{r.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {card.gauge && (
        <div className="powercard__gauge" aria-label={card.gauge.label}>
          <span className="powercard__bar">
            <i style={{ left: `${Math.round(Math.max(0, Math.min(1, card.gauge.value)) * 100)}%` }} />
          </span>
          <span className="powercard__ends">
            <small>{card.gauge.low}</small>
            <b>{card.gauge.label}</b>
            <small>{card.gauge.high}</small>
          </span>
        </div>
      )}
      {card.list && (
        <ol className="powercard__list">
          {card.list.slice(0, max).map((r) => (
            <li key={`${r.label}|${r.sub ?? ""}`}>
              <span>
                {r.label}
                {r.sub && !strip && <small className="powercard__sub">{r.sub}</small>}
              </span>
              <b className={r.tone ? `is-${r.tone}` : undefined}>{r.value}</b>
            </li>
          ))}
        </ol>
      )}
      {card.text && <p className="powercard__text">{card.text}</p>}
      {power?.warning && <p className="powercard__warn">{power.warning}</p>}
    </div>
  );
}
