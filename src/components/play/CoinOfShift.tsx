"use client";
// Arnold's coin of the shift (owner, 2026-12-11): a new coin every 8 hours, rotating high cap,
// mid cap and low cap, with real CoinGecko data, a short true story, a question and the coin's
// CoinGecko page. Data side: /api/desk/coin (lessons session). Never shows numbers without data.
import { useEffect, useState } from "react";
import type { Mission, QuestionStep } from "@/lib/lesson/types";
import { effectiveRoast, type ProgressionState } from "@/lib/progression";
import { fmtPct, fmtPrice } from "@/lib/market/candles";
import { pricesToCandles } from "@/lib/market/timeframes";
import { ProChart } from "@/components/chart/ProChart";
import { ArtSlot, TactileButton } from "@/components/ui";
import { MissionPlayer, RichText } from "./MissionPlayer";
import { SeeOnCoinGecko } from "./CoinGecko";
import { api } from "@/lib/api";
import { LiveSource } from "./LiveSource";

type Num = number | null;
type CoinData = {
  shift: { key: string; day: string; index: number; startsAt: string; endsAt: string };
  band: "high" | "mid" | "low";
  bandLabel: string;
  coin: { id: string; name: string; symbol: string; image: string | null; coingeckoUrl: string; homepage: string | null };
  story: { intro: string | null; introSource: string | null; facts: string[]; warning: string };
  data: { price: number; change1h: Num; change24h: Num; change7d: Num; change30d: Num; change1y: Num; marketCap: Num; rank: Num; volume24h: Num; circulatingSupply: Num; maxSupply: Num; ath: Num; athDate: string | null; athChangePct: Num; sparkline7d: number[] | null };
  question: QuestionStep;
  fetchedAt: string;
};
type Load = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; data: CoinData };

const SHIFT_NAMES = ["Morning shift", "Day shift", "Night shift"];
const big = (v: Num) => (v === null ? "–" : v >= 1e12 ? `$${(v / 1e12).toFixed(2)}T` : v >= 1e9 ? `$${(v / 1e9).toFixed(2)}B` : v >= 1e6 ? `$${(v / 1e6).toFixed(1)}M` : `$${fmtPrice(v)}`);
const count = (v: Num) => (v === null ? "–" : v >= 1e9 ? `${(v / 1e9).toFixed(1)}B` : v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : v.toLocaleString("en-US", { maximumFractionDigits: 0 }));
const DONE = (key: string) => `soltopia.desk.coin.${key}`;
const hhmm = (d: Date) => d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });

export function CoinOfShift({ p, onPlaying }: { p: ProgressionState; onPlaying: (on: boolean) => void }) {
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [playing, setPlaying] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  async function fetchCoin() {
    setLoad({ status: "loading" });
    try {
      const res = await fetch(api("/api/desk/coin"), { cache: "no-store" });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.error ?? "No signal");
      setLoad({ status: "ready", data: body as CoinData });
      setDone(localStorage.getItem(DONE(body.shift.key)));
    } catch (e) {
      setLoad({ status: "error", message: e instanceof Error ? e.message : "No signal" });
    }
  }
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchCoin();
  }, []);

  function play(on: boolean) {
    setPlaying(on);
    onPlaying(on);
  }

  if (load.status === "loading")
    return (
      <section className="shift" aria-busy="true">
        <p className="shift__eyebrow">Coin of the shift</p>
        <p>Arnold is picking a coin…</p>
      </section>
    );
  if (load.status === "error")
    return (
      <section className="shift">
        <p className="shift__eyebrow">Coin of the shift</p>
        <div className="live-error" role="alert">
          <p>{load.message.startsWith("No signal") ? load.message : `No signal: ${load.message}`}. Arnold never fills in made-up numbers.</p>
          <TactileButton onClick={() => void fetchCoin()}>Try again</TactileButton>
        </div>
      </section>
    );

  const d = load.data;
  if (playing) {
    const mission: Mission = { id: `coin-${d.shift.key}`, world: "desk", kind: "story", title: `${d.coin.name} with Arnold`, goal: "", steps: [d.question] };
    return (
      <MissionPlayer
        retry={false}
        exitLabel="Back to Arnold's Desk"
        mission={mission}
        roast={effectiveRoast(p.profile)}
        onExit={() => play(false)}
        onDone={(score) => {
          const v = score.correct === score.total ? "right" : "tried";
          localStorage.setItem(DONE(d.shift.key), v);
          setDone(v);
          play(false);
        }}
      />
    );
  }

  const at = Date.parse(d.fetchedAt);
  const hourly: [number, number][] = (d.data.sparkline7d ?? []).map((v, i, a) => [at - (a.length - 1 - i) * 3_600_000, v]);
  const candles = hourly.length > 8 ? pricesToCandles(hourly, 4 * 3_600_000).candles : [];
  const ends = new Date(d.shift.endsAt);
  const changes: [string, Num][] = [
    ["1h", d.data.change1h],
    ["24h", d.data.change24h],
    ["7d", d.data.change7d],
    ["30d", d.data.change30d],
    ["1y", d.data.change1y],
  ];

  return (
    <section className={`shift shift--${d.band}`} aria-labelledby="shift-h">
      <div className="shift__top">
        <p className="shift__eyebrow">Coin of the shift · {SHIFT_NAMES[d.shift.index] ?? "Shift"}</p>
        <span className={`shift__band shift__band--${d.band}`}>{d.bandLabel}</span>
      </div>
      <div className="shift__coin">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {d.coin.image && <img src={d.coin.image} alt="" className="shift__logo" />}
        <div>
          <h2 id="shift-h">
            {d.coin.name} <small>{d.coin.symbol.toUpperCase()}</small>
          </h2>
          <p className="shift__price">
            <LiveSource endpoint="/coins/markets" fetchedAt={d.fetchedAt}>
              <b>${fmtPrice(d.data.price)}</b>
            </LiveSource>
            {d.data.rank !== null && <em>Rank #{d.data.rank}</em>}
          </p>
        </div>
      </div>
      <ul className="shift__changes">
        {changes.map(([k, v]) => (
          <li key={k} className={v === null ? "" : v >= 0 ? "is-up" : "is-down"}>
            <span>{k}</span>
            <b>{v === null ? "–" : fmtPct(v)}</b>
          </li>
        ))}
      </ul>

      {candles.length > 2 && (
        <ProChart candles={candles} candleSize="4-hour" coin={d.coin.id} coinName={d.coin.name} baseLabel="7D" baseNote="4-hour candles built from CoinGecko's hourly prices, last 7 days" />
      )}

      <dl className="shift__stats">
        <div>
          <dt>Market cap</dt>
          <dd>{big(d.data.marketCap)}</dd>
        </div>
        <div>
          <dt>24h volume</dt>
          <dd>{big(d.data.volume24h)}</dd>
        </div>
        <div>
          <dt>Coins out</dt>
          <dd>{count(d.data.circulatingSupply)}</dd>
        </div>
        <div>
          <dt>Max supply</dt>
          <dd>{d.data.maxSupply === null ? "None listed" : count(d.data.maxSupply)}</dd>
        </div>
        <div>
          <dt>All-time high</dt>
          <dd>
            {d.data.ath === null ? "–" : `$${fmtPrice(d.data.ath)}`}
            {d.data.athDate && <small> {new Date(d.data.athDate).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}</small>}
          </dd>
        </div>
        <div>
          <dt>From the high</dt>
          <dd className={d.data.athChangePct !== null && d.data.athChangePct < 0 ? "is-down" : ""}>{d.data.athChangePct === null ? "–" : fmtPct(d.data.athChangePct)}</dd>
        </div>
      </dl>

      <div className="shift__story">
        <div className="shift__arnold">
          <ArtSlot id="arnold.idle" decorative />
        </div>
        <div className="shift__bubble">
          <b className="shift__who">Arnold</b>
          <RichText text={d.story.facts.map((f) => `- ${f}`).join("\n")} className="shift__facts" />
          {/* The project's own blurb is often jargon; plain facts first, the blurb on a tap (critique #10). */}
          {d.story.intro && (
            <details className="shift__more">
              <summary>How {d.coin.name} describes itself</summary>
              <blockquote className="shift__intro">
                <p>{d.story.intro}</p>
                {d.story.introSource && <cite>{d.story.introSource}</cite>}
              </blockquote>
            </details>
          )}
        </div>
      </div>
      <p className={`shift__warn${d.band === "low" ? " is-strong" : ""}`}>{d.story.warning}</p>

      <SeeOnCoinGecko coin={d.coin.id} coinName={d.coin.name} />
      {done ? (
        <p className="shift__done">
          {done === "right" ? "You got this shift's question right." : "You tried this shift's question."} Next coin at {hhmm(ends)}.
        </p>
      ) : (
        <TactileButton big tone="mint" onClick={() => play(true)}>
          Answer Arnold&apos;s question
        </TactileButton>
      )}
      <p className="shift__next">A new coin every 8 hours: high cap, mid cap, then low cap. Next one at {hhmm(ends)}.</p>
    </section>
  );
}
