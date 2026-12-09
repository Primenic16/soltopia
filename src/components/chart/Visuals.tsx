"use client";
// Charts drawn from real data for live questions: bars, a price line and a
// donut. Every number comes from the step; nothing is invented here.
import type { Visual } from "@/lib/lesson/types";
import { fmtPrice } from "@/lib/market/candles";

const DONUT_COLORS = ["#9945ff", "#14f195", "#ffb547", "#ff6b8b", "#4cc9f0", "#b8a6d9"];

export function VisualView({ visual }: { visual: Visual }) {
  return (
    <figure className="viz">
      <span className="viz__tag">Real data</span>
      {visual.type === "bars" && <Bars bars={visual.bars} />}
      {visual.type === "line" && <Line points={visual.points} unit={visual.unit} />}
      {visual.type === "donut" && <Donut slices={visual.slices} />}
      {visual.note && <figcaption className="viz__note">{visual.note}</figcaption>}
    </figure>
  );
}

/** Horizontal bars. Negative values grow left from a centre line. */
export function Bars({
  bars,
  onPick,
  picked,
  correct,
}: {
  bars: { label: string; value: number; display: string }[];
  onPick?: (i: number) => void;
  picked?: number;
  correct?: number;
}) {
  const signed = bars.some((b) => b.value < 0);
  const max = Math.max(...bars.map((b) => Math.abs(b.value)), 1e-12);
  return (
    <ul className={`bars ${signed ? "bars--signed" : ""}`}>
      {bars.map((b, i) => {
        const w = `${Math.max(2, (Math.abs(b.value) / max) * (signed ? 50 : 100))}%`;
        const state = correct === undefined ? "" : i === correct ? "is-right" : i === picked ? "is-wrong" : "is-dim";
        const inner = (
          <>
            <span className="bars__label">{b.label}</span>
            <span className="bars__track">
              <span className={`bars__fill ${b.value < 0 ? "is-neg" : ""}`} style={signed ? { width: w, [b.value < 0 ? "right" : "left"]: "50%" } : { width: w }} />
            </span>
            <span className="bars__value">{b.display}</span>
          </>
        );
        return (
          <li key={i} className={state}>
            {onPick ? (
              <button type="button" className="bars__row" data-sfx="none" onClick={() => onPick(i)}>
                {inner}
              </button>
            ) : (
              <div className="bars__row">{inner}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function Line({ points, unit }: { points: { label: string; value: number }[]; unit: "$" | "%" }) {
  const W = 320, H = 150, P = { l: 6, r: 58, t: 12, b: 22 };
  const vs = points.map((p) => p.value);
  const lo = Math.min(...vs), hi = Math.max(...vs);
  const span = hi - lo || 1;
  const x = (i: number) => P.l + (i / Math.max(1, points.length - 1)) * (W - P.l - P.r);
  const y = (v: number) => P.t + (1 - (v - lo) / span) * (H - P.t - P.b);
  const fmt = (v: number) => (unit === "$" ? `$${fmtPrice(v)}` : `${v.toFixed(1)}%`);
  const d = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");
  const up = vs[vs.length - 1] >= vs[0];
  const area = `${d} L${x(points.length - 1).toFixed(1)},${H - P.b} L${x(0).toFixed(1)},${H - P.b} Z`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="viz__svg" role="img" aria-label={`Line chart from ${fmt(vs[0])} to ${fmt(vs[vs.length - 1])}`}>
      {[hi, (hi + lo) / 2, lo].map((v, i) => (
        <g key={i}>
          <line x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} className="chart__grid" />
          <text x={W - P.r + 4} y={y(v) + 4} className="chart__axis">
            {fmt(v)}
          </text>
        </g>
      ))}
      <path d={area} className={`viz__area ${up ? "is-up" : "is-down"}`} />
      <path d={d} className={`viz__line ${up ? "is-up" : "is-down"}`} />
      {points.map((p, i) => (
        <circle key={i} cx={x(i)} cy={y(p.value)} r={i === 0 || i === points.length - 1 ? 4 : 2.2} className={`viz__dot ${up ? "is-up" : "is-down"}`} />
      ))}
      <text x={x(0)} y={H - 6} className="chart__axis">
        {points[0].label}
      </text>
      <text x={x(points.length - 1)} y={H - 6} textAnchor="end" className="chart__axis">
        {points[points.length - 1].label}
      </text>
    </svg>
  );
}

function Donut({ slices }: { slices: { label: string; value: number; display: string }[] }) {
  const total = slices.reduce((a, s) => a + Math.max(0, s.value), 0) || 1;
  const R = 52, C = 2 * Math.PI * R;
  let acc = 0;
  return (
    <div className="donut">
      <svg viewBox="0 0 140 140" className="donut__svg" role="img" aria-label={slices.map((s) => `${s.label} ${s.display}`).join(", ")}>
        <g transform="rotate(-90 70 70)">
          {slices.map((s, i) => {
            const len = (Math.max(0, s.value) / total) * C;
            const el = <circle key={i} cx="70" cy="70" r={R} fill="none" stroke={DONUT_COLORS[i % DONUT_COLORS.length]} strokeWidth="24" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-acc} />;
            acc += len;
            return el;
          })}
        </g>
      </svg>
      <ul className="donut__legend">
        {slices.map((s, i) => (
          <li key={i}>
            <i style={{ background: DONUT_COLORS[i % DONUT_COLORS.length] }} />
            <span>{s.label}</span>
            <b>{s.display}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}
