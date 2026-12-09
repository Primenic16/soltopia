"use client";
// Lightweight SVG candle chart: no chart library, works with touch and mouse,
// and every candle is a real button when the chart is a question.
import type { Candle } from "@/lib/market/candles";
import { fmtPrice } from "@/lib/market/candles";

type Props = {
  candles: Candle[];
  highlight?: number;
  /** Makes candles tappable (chart-pick questions). */
  onPick?: (i: number) => void;
  picked?: number;
  /** After answering: ring the right candle. */
  correct?: number;
  /** Teaching card: label open, high, low, close on the first candle. */
  labels?: boolean;
  /** Real data or a hand-made illustration (shown as a tag). */
  illustration: boolean;
  caption?: string;
};

const W = 360;
const H = 200;
const PAD = { t: 14, r: 52, b: 16, l: 8 };

export function CandleChart({ candles, highlight, onPick, picked, correct, labels, illustration, caption }: Props) {
  const hi = Math.max(...candles.map((c) => c.h));
  const lo = Math.min(...candles.map((c) => c.l));
  const span = hi - lo || 1;
  const y = (v: number) => PAD.t + ((hi - v) / span) * (H - PAD.t - PAD.b);
  const slot = (W - PAD.l - PAD.r) / candles.length;
  const bodyW = Math.max(2, Math.min(28, slot * 0.62));
  const x = (i: number) => PAD.l + slot * i + slot / 2;
  const labelMode = labels && candles.length === 1;

  return (
    <figure className="chart">
      <span className={`chart__tag ${illustration ? "is-demo" : "is-live"}`}>{illustration ? "Illustration" : "Real data"}</span>
      <svg viewBox={`0 0 ${W} ${H}`} className="chart__svg" role={onPick ? "group" : "img"} aria-label={caption ?? `${candles.length} candles`}>
        {[hi, (hi + lo) / 2, lo].map((v) => (
          <g key={v}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} className="chart__grid" />
            {!illustration && (
              <text x={W - PAD.r + 4} y={y(v) + 4} className="chart__axis">
                {fmtPrice(v)}
              </text>
            )}
          </g>
        ))}
        {candles.map((c, i) => {
          const up = c.c >= c.o;
          const top = y(Math.max(c.o, c.c));
          const bot = y(Math.min(c.o, c.c));
          const cls = [
            "chart__candle",
            up ? "is-up" : "is-down",
            i === highlight ? "is-highlight" : "",
            i === picked ? "is-picked" : "",
            i === correct ? "is-correct" : "",
          ].join(" ");
          const shape = (
            <>
              {(i === highlight || i === correct) && <rect x={x(i) - slot / 2 + 1} y={2} width={slot - 2} height={H - 4} rx={6} className="chart__ring" />}
              <line x1={x(i)} x2={x(i)} y1={y(c.h)} y2={y(c.l)} className="chart__wick" />
              <rect x={x(i) - bodyW / 2} y={top} width={bodyW} height={Math.max(1.5, bot - top)} rx={Math.min(3, bodyW / 4)} className="chart__body" />
            </>
          );
          return onPick ? (
            <g key={i} className={`${cls} is-tappable`} role="button" tabIndex={0} aria-label={`Candle ${i + 1} of ${candles.length}`} onClick={() => onPick(i)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onPick(i))}>
              <rect x={x(i) - slot / 2} y={0} width={slot} height={H} fill="transparent" />
              {shape}
            </g>
          ) : (
            <g key={i} className={cls}>
              {shape}
            </g>
          );
        })}
        {labelMode && (
          <g className="chart__labels">
            {(
              [
                ["High", candles[0].h],
                ["Close", candles[0].c],
                ["Open", candles[0].o],
                ["Low", candles[0].l],
              ] as const
            ).map(([name, v]) => (
              <g key={name}>
                <line x1={x(0) + bodyW / 2 + 4} x2={x(0) + 70} y1={y(v)} y2={y(v)} className="chart__lead" />
                <text x={x(0) + 74} y={y(v) + 4}>
                  {name}
                </text>
              </g>
            ))}
          </g>
        )}
      </svg>
      {caption && <figcaption className="chart__caption">{caption}</figcaption>}
    </figure>
  );
}
