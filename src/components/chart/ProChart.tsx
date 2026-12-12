"use client";
// Pro chart for CoinGecko questions (owner, 2026-12-11: "I want to feel like I'm on the CoinGecko
// app with charts in days, in 15 minutes, 1 hour... technical indicators. Make it professional").
// - "Question" tab: the exact candles the question is about (tappable for chart-pick questions).
// - 15m / 30m / 1H / 4H / 1D tabs: live CoinGecko candles from /api/market/candles, to explore.
// - Indicators: MA 20, EMA 50, Bollinger Bands, RSI 14, MACD. Crosshair with an OHLC readout.
// Only real data. If a timeframe doesn't load, it says "No signal" and draws nothing.
// While a question hides the coin's name, the header and the live tabs stay locked until you answer.
import { useEffect, useMemo, useRef, useState } from "react";
import type { Candle } from "@/lib/market/candles";
import { fmtPct, fmtPrice } from "@/lib/market/candles";
import { bollinger, closes, ema, macd, rsi, sma, type Series } from "@/lib/market/indicators";
import { TF_LABEL, TIMEFRAMES, type Timeframe } from "@/lib/market/timeframes";
import { CoinGeckoMark, coinPage } from "@/components/play/CoinGecko";
import { api } from "@/lib/api";
import { LiveSource } from "@/components/play/LiveSource";

type Ind = "ma" | "ema" | "bb" | "rsi" | "macd";
const INDS: { id: Ind; label: string; need: number }[] = [
  { id: "ma", label: "MA 20", need: 20 },
  { id: "ema", label: "EMA 50", need: 50 },
  { id: "bb", label: "Bollinger", need: 20 },
  { id: "rsi", label: "RSI 14", need: 15 },
  { id: "macd", label: "MACD", need: 35 },
];

type Ticker = { current_price: number; price_change_percentage_24h: number | null; market_cap: number; total_volume: number; market_cap_rank: number | null; symbol: string; name: string } | null;
type TfData = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; candles: Candle[]; note: string; fetchedAt: string; liveLast: boolean; ticker: Ticker };

type Props = {
  candles: Candle[];
  /** e.g. "4-hour" or "daily": how big the question's candles are. */
  candleSize?: string;
  coin: string;
  coinName: string;
  /** The question hides the coin's name: no header, no live tabs until answered. */
  hidden?: boolean;
  highlight?: number;
  onPick?: (i: number) => void;
  picked?: number;
  correct?: number;
  /** Name of the first tab (default "Question"). */
  baseLabel?: string;
  /** Footer note for the first tab. */
  baseNote?: string;
};

const W = 360;
const MAIN_H = 210;
const SUB_H = 64;
const PAD = { l: 6, r: 56, t: 10, b: 18 };

const big = (v: number) => (v >= 1e12 ? `$${(v / 1e12).toFixed(2)}T` : v >= 1e9 ? `$${(v / 1e9).toFixed(2)}B` : v >= 1e6 ? `$${(v / 1e6).toFixed(1)}M` : `$${fmtPrice(v)}`);

function timeLabel(t: number, intraday: boolean) {
  const d = new Date(t);
  return intraday ? d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }) : d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

function path(series: Series, x: (i: number) => number, y: (v: number) => number) {
  let d = "";
  let pen = false;
  series.forEach((v, i) => {
    if (v === null || !Number.isFinite(v)) {
      pen = false;
      return;
    }
    d += `${pen ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`;
    pen = true;
  });
  return d;
}

export function ProChart({ candles: qCandles, candleSize, coin, coinName, hidden, highlight, onPick, picked, correct, baseLabel = "Question", baseNote }: Props) {
  const [tf, setTf] = useState<"q" | Timeframe>("q");
  const [on, setOn] = useState<Set<Ind>>(new Set());
  const [data, setData] = useState<Partial<Record<Timeframe, TfData>>>({});
  const [hover, setHover] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const locked = !!hidden;

  // Header ticker: fetched once (cheap: the server caches it) unless the name is hidden.
  const [ticker, setTicker] = useState<Ticker>(null);
  const [tickerAt, setTickerAt] = useState<string | null>(null);
  useEffect(() => {
    if (locked) return;
    let live = true;
    fetch(api(`/api/market/candles?id=${encodeURIComponent(coin)}&tf=4h`))
      .then((r) => (r.ok ? r.json() : null))
      .then((b) => {
        if (!live || !b) return;
        setTicker(b.ticker ?? null);
        setTickerAt(b.tickerAt ?? null);
        setData((d) => (d["4h"] ? d : { ...d, "4h": { status: "ready", candles: b.candles, note: b.note, fetchedAt: b.fetchedAt, liveLast: !!b.liveLast, ticker: b.ticker ?? null } }));
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [coin, locked]);

  function pickTf(next: "q" | Timeframe) {
    setTf(next);
    setHover(null);
    if (next === "q" || data[next]?.status === "ready" || data[next]?.status === "loading") return;
    setData((d) => ({ ...d, [next]: { status: "loading" } }));
    fetch(api(`/api/market/candles?id=${encodeURIComponent(coin)}&tf=${next}`))
      .then(async (r) => {
        const b = await r.json().catch(() => ({}));
        if (!r.ok || !Array.isArray(b.candles) || b.candles.length < 2) throw new Error(b?.error ?? "No data");
        setData((d) => ({ ...d, [next]: { status: "ready", candles: b.candles, note: b.note, fetchedAt: b.fetchedAt, liveLast: !!b.liveLast, ticker: b.ticker ?? null } }));
        if (b.ticker) {
          setTicker(b.ticker);
          setTickerAt(b.tickerAt ?? null);
        }
      })
      .catch((e: Error) => setData((d) => ({ ...d, [next]: { status: "error", message: e.message } })));
  }

  const view = tf === "q" ? null : data[tf];
  const cs: Candle[] = tf === "q" ? qCandles : view?.status === "ready" ? view.candles : [];
  const intraday = tf === "q" ? /min|hour|30m|4h/i.test(candleSize ?? "") : tf !== "1d";
  const pickable = tf === "q" && !!onPick;

  const ind = useMemo(() => {
    const v = closes(cs);
    return {
      ma: on.has("ma") ? sma(v, 20) : null,
      ema: on.has("ema") ? ema(v, 50) : null,
      bb: on.has("bb") ? bollinger(v, 20, 2) : null,
      rsi: on.has("rsi") ? rsi(v, 14) : null,
      macd: on.has("macd") ? macd(v) : null,
    };
  }, [cs, on]);

  const n = cs.length;
  const subs = (ind.rsi ? 1 : 0) + (ind.macd ? 1 : 0);
  const H = MAIN_H + subs * SUB_H;
  let hi = n ? Math.max(...cs.map((c) => c.h)) : 1;
  let lo = n ? Math.min(...cs.map((c) => c.l)) : 0;
  for (const s of [ind.ma, ind.ema, ind.bb?.upper, ind.bb?.lower]) s?.forEach((v) => v !== null && ((hi = Math.max(hi, v)), (lo = Math.min(lo, v))));
  const span = hi - lo || 1;
  const y = (v: number) => PAD.t + ((hi - v) / span) * (MAIN_H - PAD.t - PAD.b);
  const slot = (W - PAD.l - PAD.r) / Math.max(1, n);
  const bodyW = Math.max(1.4, Math.min(22, slot * 0.64));
  const x = (i: number) => PAD.l + slot * i + slot / 2;
  const last = cs[n - 1];
  const shown = hover !== null ? cs[hover] : last;
  const prevClose = hover !== null && hover > 0 ? cs[hover - 1].c : shown?.o;
  const chg = shown && prevClose ? ((shown.c - prevClose) / prevClose) * 100 : 0;

  function onMove(e: React.PointerEvent<SVGSVGElement>) {
    const box = svgRef.current?.getBoundingClientRect();
    if (!box || !n) return;
    const px = ((e.clientX - box.left) / box.width) * W;
    const i = Math.floor((px - PAD.l) / slot);
    setHover(i >= 0 && i < n ? i : null);
  }

  // Price lines on round, even steps (critique 2026-12-12, #10: labels read 852.5 / 812 / 771.51).
  const { grid, label: axisLabel } = niceTicks(hi - span, hi);
  const tIdx = n > 1 ? [0, Math.floor(n / 3), Math.floor((2 * n) / 3), n - 1] : [0];
  const tfLabel = tf === "q" ? `${baseLabel}${candleSize ? ` · ${candleSize}` : ""}` : TF_LABEL[tf];

  return (
    <figure className="pro" aria-label={`${hidden ? "Real coin" : coinName} chart, ${tfLabel}`}>
      <header className="pro__head">
        {locked ? (
          <div className="pro__coin">
            <b>Real coin, name hidden</b>
            <span>Answer first, then explore its live chart</span>
          </div>
        ) : (
          <div className="pro__coin">
            <b>
              {coinName} {ticker && <small>{ticker.symbol.toUpperCase()}</small>}
              {ticker?.market_cap_rank && <em>#{ticker.market_cap_rank}</em>}
            </b>
            {ticker ? (
              <span>
                {tickerAt ? (
                  <LiveSource endpoint="/coins/markets" fetchedAt={tickerAt}>
                    <strong>${fmtPrice(ticker.current_price)}</strong>
                  </LiveSource>
                ) : (
                  <strong>${fmtPrice(ticker.current_price)}</strong>
                )}{" "}
                {ticker.price_change_percentage_24h !== null && <i className={ticker.price_change_percentage_24h >= 0 ? "is-up" : "is-down"}>{fmtPct(ticker.price_change_percentage_24h)} 24h</i>}
              </span>
            ) : (
              <span>Live price loading…</span>
            )}
          </div>
        )}
        {!locked && ticker && (
          <dl className="pro__stats">
            <div><dt>Mkt cap</dt><dd>{big(ticker.market_cap)}</dd></div>
            <div><dt>24h vol</dt><dd>{big(ticker.total_volume)}</dd></div>
          </dl>
        )}
      </header>

      <div className="pro__tabs" role="tablist" aria-label="Timeframe">
        <button type="button" role="tab" aria-selected={tf === "q"} className={tf === "q" ? "is-on" : ""} onClick={() => pickTf("q")}>
          {baseLabel}
        </button>
        {TIMEFRAMES.map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tf === t} className={tf === t ? "is-on" : ""} disabled={locked} title={locked ? "Answer first" : undefined} onClick={() => pickTf(t)}>
            {TF_LABEL[t]}
          </button>
        ))}
      </div>

      <div className="pro__inds" aria-label="Indicators">
        {INDS.map((d) => (
          <button
            key={d.id}
            type="button"
            aria-pressed={on.has(d.id)}
            className={`pro__ind pro__ind--${d.id}${on.has(d.id) ? " is-on" : ""}`}
            onClick={() => setOn((s) => { const t = new Set(s); if (t.has(d.id)) t.delete(d.id); else t.add(d.id); return t; })}
          >
            {d.label}
          </button>
        ))}
      </div>

      {shown && (
        <p className="pro__ohlc" aria-live="polite">
          <span>{timeLabel(shown.t, intraday)}</span>
          <span>O <b>{fmtPrice(shown.o)}</b></span>
          <span>H <b>{fmtPrice(shown.h)}</b></span>
          <span>L <b>{fmtPrice(shown.l)}</b></span>
          <span>C <b>{fmtPrice(shown.c)}</b></span>
          <span className={chg >= 0 ? "is-up" : "is-down"}>{fmtPct(chg)}</span>
        </p>
      )}

      {view?.status === "loading" ? (
        <div className="pro__empty" aria-busy="true">Loading {TF_LABEL[tf as Timeframe]} candles from CoinGecko…</div>
      ) : view?.status === "error" ? (
        <div className="pro__empty" role="alert">
          No signal for {TF_LABEL[tf as Timeframe]} right now. We never draw made-up candles.
          <button type="button" onClick={() => { setData((d) => ({ ...d, [tf]: undefined })); pickTf(tf); }}>Try again</button>
        </div>
      ) : (
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="pro__svg"
          role={pickable ? "group" : "img"}
          aria-label={`${n} candles`}
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
        >
          {grid.map((v, k) => (
            <g key={k}>
              <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} className="pro__grid" />
              <text x={W - PAD.r + 4} y={y(v) + 3} className="pro__axis">{axisLabel(v)}</text>
            </g>
          ))}
          {tIdx.map((i) => cs[i] && (
            <text key={i} x={Math.min(W - PAD.r - 30, Math.max(PAD.l, x(i) - 18))} y={MAIN_H - 4} className="pro__axis">{timeLabel(cs[i].t, intraday)}</text>
          ))}

          {ind.bb && (
            <g className="pro__bb">
              <path d={path(ind.bb.upper, x, y)} />
              <path d={path(ind.bb.mid, x, y)} className="pro__bb-mid" />
              <path d={path(ind.bb.lower, x, y)} />
            </g>
          )}

          {cs.map((c, i) => {
            const up = c.c >= c.o;
            const top = y(Math.max(c.o, c.c));
            const bot = y(Math.min(c.o, c.c));
            const cls = ["pro__candle", up ? "is-up" : "is-down", tf === "q" && i === highlight ? "is-highlight" : "", tf === "q" && i === picked ? "is-picked" : "", tf === "q" && i === correct ? "is-correct" : ""].join(" ");
            const shape = (
              <>
                {tf === "q" && (i === highlight || i === correct || i === picked) && <rect x={x(i) - slot / 2 + 0.5} y={2} width={slot - 1} height={MAIN_H - PAD.b} rx={4} className="pro__ring" />}
                <line x1={x(i)} x2={x(i)} y1={y(c.h)} y2={y(c.l)} className="pro__wick" />
                <rect x={x(i) - bodyW / 2} y={top} width={bodyW} height={Math.max(1, bot - top)} className="pro__body" />
              </>
            );
            return pickable ? (
              <g key={i} className={`${cls} is-tappable`} role="button" tabIndex={0} aria-label={`Candle ${i + 1} of ${n}`} onClick={() => onPick!(i)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onPick!(i))}>
                <rect x={x(i) - slot / 2} y={0} width={slot} height={MAIN_H} fill="transparent" />
                {shape}
              </g>
            ) : (
              <g key={i} className={cls}>{shape}</g>
            );
          })}

          {ind.ma && <path d={path(ind.ma, x, y)} className="pro__line pro__line--ma" />}
          {ind.ema && <path d={path(ind.ema, x, y)} className="pro__line pro__line--ema" />}

          {last && (
            <g className={`pro__last ${last.c >= last.o ? "is-up" : "is-down"}`}>
              <line x1={PAD.l} x2={W - PAD.r} y1={y(last.c)} y2={y(last.c)} />
              <rect x={W - PAD.r + 1} y={y(last.c) - 8} width={PAD.r - 2} height={16} rx={3} />
              <text x={W - PAD.r + 4} y={y(last.c) + 4}>{fmtPrice(last.c)}</text>
            </g>
          )}

          {hover !== null && cs[hover] && (
            <g className="pro__cross" pointerEvents="none">
              <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={H - 2} />
              <line x1={PAD.l} x2={W - PAD.r} y1={y(cs[hover].c)} y2={y(cs[hover].c)} />
            </g>
          )}

          {ind.rsi && (
            <g transform={`translate(0 ${MAIN_H})`} className="pro__sub">
              <line x1={PAD.l} x2={W - PAD.r} y1={0} y2={0} className="pro__sep" />
              {[70, 30].map((lvl) => (
                <g key={lvl}>
                  <line x1={PAD.l} x2={W - PAD.r} y1={6 + ((100 - lvl) / 100) * (SUB_H - 12)} y2={6 + ((100 - lvl) / 100) * (SUB_H - 12)} className="pro__level" />
                  <text x={W - PAD.r + 4} y={9 + ((100 - lvl) / 100) * (SUB_H - 12)} className="pro__axis">{lvl}</text>
                </g>
              ))}
              <path d={path(ind.rsi, x, (v) => 6 + ((100 - v) / 100) * (SUB_H - 12))} className="pro__line pro__line--rsi" />
              <text x={PAD.l + 2} y={12} className="pro__sublabel">RSI 14{(() => { const v = ind.rsi![hover ?? n - 1]; return v !== null && v !== undefined ? ` · ${v.toFixed(1)}` : ""; })()}</text>
            </g>
          )}

          {ind.macd && (() => {
            const m = ind.macd;
            const vals = [...m.line, ...m.signal, ...m.hist].filter((v): v is number => v !== null);
            const top = Math.max(...vals, 0);
            const bot = Math.min(...vals, 0);
            const sp = top - bot || 1;
            const my = (v: number) => 6 + ((top - v) / sp) * (SUB_H - 12);
            return (
              <g transform={`translate(0 ${MAIN_H + (ind.rsi ? SUB_H : 0)})`} className="pro__sub">
                <line x1={PAD.l} x2={W - PAD.r} y1={0} y2={0} className="pro__sep" />
                {m.hist.map((v, i) => v !== null && <rect key={i} x={x(i) - bodyW / 2} width={bodyW} y={Math.min(my(v), my(0))} height={Math.max(0.8, Math.abs(my(v) - my(0)))} className={v >= 0 ? "pro__hist is-up" : "pro__hist is-down"} />)}
                <path d={path(m.line, x, my)} className="pro__line pro__line--macd" />
                <path d={path(m.signal, x, my)} className="pro__line pro__line--signal" />
                <text x={PAD.l + 2} y={12} className="pro__sublabel">MACD 12 26 9</text>
              </g>
            );
          })()}
        </svg>
      )}

      {[...on].some((id) => n < INDS.find((d) => d.id === id)!.need) && n > 0 && (
        <p className="pro__warn">Some indicators need more candles than this view has. Try 15m or 4H.</p>
      )}
      <figcaption className="pro__foot">
        <span className="pro__live" aria-hidden /> Real data ·{" "}
        {tf === "q" ? baseNote ?? `the candles this question is about${candleSize ? ` (${candleSize})` : ""}` : view?.status === "ready" ? view.note : "CoinGecko"}
        {" · "}
        <a href={coinPage(locked ? undefined : coin)} target="_blank" rel="noreferrer" className="pro__cg">
          <CoinGeckoMark /> <b className="cg__word">CoinGecko</b>
        </a>
      </figcaption>
    </figure>
  );
}

/** About four price lines on a 1/2/2.5/5 × 10ⁿ step inside [lo, hi], all shown with the same decimals. */
export function niceTicks(lo: number, hi: number): { grid: number[]; label: (v: number) => string } {
  const span = hi - lo;
  if (!(span > 0)) return { grid: [hi], label: (v) => fmtPrice(v) };
  const raw = span / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((st) => st >= raw) ?? 10 * mag;
  const grid: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-9; v += step) grid.push(Number(v.toPrecision(12)));
  const dec = Math.max(0, -Math.floor(Math.log10(step) + 1e-9) + (step / mag === 2.5 ? 1 : 0));
  const fmt = new Intl.NumberFormat("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec });
  return { grid: grid.reverse(), label: (v) => fmt.format(v) };
}
