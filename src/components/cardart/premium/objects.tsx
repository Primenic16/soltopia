// Premium objects for lesson-card scenes. Same house rules as kit.tsx: light from the top-left,
// three tones per colour, no outlines, detail lines in the object's own shade.
import type { ReactNode } from "react";
import { T, INK, g, useU, starPath, type Tone } from "./kit";

/** Banknote seen slightly from above: paper with a seal, guilloche lines and a corner value. */
export function Banknote({ x, y, s = 1, rot = 0, tone = "mint" as Tone }: { x: number; y: number; s?: number; rot?: number; tone?: Tone }) {
  const u = useU();
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <rect x="-30" y="-15" width="62" height="34" rx="5" fill={T[tone][2]} />
      <rect x="-32" y="-18" width="62" height="34" rx="5" fill={g(u, tone)} />
      <rect x="-28" y="-14" width="54" height="26" rx="3" fill="none" stroke={T[tone][2]} strokeWidth="1.4" opacity="0.6" />
      <circle cx="-1" cy="-1" r="8.5" fill={T[tone][0]} />
      <circle cx="-1" cy="-1" r="8.5" fill="none" stroke={T[tone][2]} strokeWidth="1.6" />
      <path d="M-1 -6 v10 M-4 -4 q3 -2 6 0 q-6 3 0 5 q-3 2 -6 0" stroke={T[tone][2]} strokeWidth="1.5" fill="none" strokeLinecap="round" />
      <path d="M-24 -8 q6 4 0 8 M22 -8 q-6 4 0 8" stroke={T[tone][2]} strokeWidth="1.4" fill="none" opacity="0.7" />
      <path d="M-31 -17 h22 l-24 20 z" fill="#fff" opacity="0.25" />
    </g>
  );
}

/** A scallop shell (the oldest money). */
export function Shell({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  const u = useU();
  const ribs = [-50, -30, -10, 10, 30, 50];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-24 2 Q-26 -26 0 -28 Q26 -26 24 2 Q12 10 0 8 Q-12 10 -24 2 Z" fill={T.peach[2]} transform="translate(2 3)" />
      <path d="M-24 2 Q-26 -26 0 -28 Q26 -26 24 2 Q12 10 0 8 Q-12 10 -24 2 Z" fill={g(u, "peach")} />
      {ribs.map((a) => (
        <path key={a} d={`M0 6 L${Math.sin((a * Math.PI) / 180) * 24} ${-Math.cos((a * Math.PI) / 180) * 26}`} stroke={T.peach[2]} strokeWidth="2" opacity="0.55" strokeLinecap="round" />
      ))}
      <path d="M-8 6 h16 l-3 7 h-10 z" fill={T.peach[2]} />
      <path d="M-19 -12 q6 -12 17 -13" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.75" />
    </g>
  );
}

/** Gold ingot: trapezoid prism with top, front and side faces. */
export function GoldBar({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  const u = useU();
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-22 -12 H18 L28 -2 H-30 Z" fill={T.butter[0]} />
      <path d="M-30 -2 H28 L24 14 H-26 Z" fill={g(u, "butter")} />
      <path d="M28 -2 L34 6 L30 18 L24 14 Z" fill={T.butter[2]} />
      <path d="M-26 14 H24 L30 18 H-20 Z" fill={T.butter[2]} opacity="0.7" />
      <path d="M-18 -9 H12" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />
      <rect x="-12" y="2" width="22" height="6" rx="2" fill={T.butter[2]} opacity="0.35" />
    </g>
  );
}

/** Glass jar with a lid; children are drawn inside (clipped to the glass). */
export function Jar({ x, y, s = 1, children, lid = "purple" as Tone, id = "jar" }: { x: number; y: number; s?: number; children?: ReactNode; lid?: Tone; id?: string }) {
  const u = useU();
  const glass = "M-26 -30 q0 -6 6 -6 h40 q6 0 6 6 v52 q0 12 -12 12 h-28 q-12 0 -12 -12 z";
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <clipPath id={`${u}-${id}`}>
        <path d={glass} />
      </clipPath>
      <path d={glass} fill="#fff" opacity="0.55" />
      <g clipPath={`url(#${u}-${id})`}>{children}</g>
      <path d={glass} fill="none" stroke={T.glass[2]} strokeWidth="2.4" />
      <path d="M-19 -24 v40" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.85" />
      <path d="M-12 -24 v12" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
      <rect x="-24" y="-44" width="48" height="12" rx="4" fill={T[lid][2]} />
      <rect x="-25" y="-46" width="48" height="11" rx="4" fill={g(u, lid)} />
      <path d="M-20 -43 h20" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
    </g>
  );
}

/** Gear with teeth; `spin` turns it slowly. */
export function Gear({ x, y, r = 16, tone = "butter" as Tone, spin = false, rev = false }: { x: number; y: number; r?: number; tone?: Tone; spin?: boolean; rev?: boolean }) {
  const u = useU();
  const teeth = 9;
  let d = "";
  for (let i = 0; i < teeth * 2; i++) {
    const a0 = (Math.PI * i) / teeth;
    const a1 = (Math.PI * (i + 1)) / teeth;
    const rr = i % 2 ? r * 0.8 : r;
    d += `${i ? "L" : "M"}${(rr * Math.cos(a0)).toFixed(2)},${(rr * Math.sin(a0)).toFixed(2)} L${(rr * Math.cos(a1)).toFixed(2)},${(rr * Math.sin(a1)).toFixed(2)} `;
  }
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={spin ? (rev ? "ca-spin-rev" : "ca-spin") : undefined}>
        <path d={d + "Z"} fill={T[tone][2]} transform="translate(1.5 2)" />
        <path d={d + "Z"} fill={g(u, `${tone}-ball`)} />
        <circle r={r * 0.34} fill={T[tone][2]} />
        <circle r={r * 0.18} fill="var(--w-soft, #fff)" />
      </g>
    </g>
  );
}

/** Magnifying glass: rim, glass with sheen, handle. Children are drawn inside the lens (clipped). */
export function Magnifier({ x, y, r = 30, children, id = "lens" }: { x: number; y: number; r?: number; children?: ReactNode; id?: string }) {
  const u = useU();
  return (
    <g>
      <clipPath id={`${u}-${id}`}>
        <circle cx={x} cy={y} r={r} />
      </clipPath>
      <g transform={`translate(${x} ${y}) rotate(40)`}>
        <rect x={r - 2} y="-7" width={r * 1.1} height="14" rx="7" fill={T.ink[2]} />
        <rect x={r - 2} y="-8" width={r * 1.1} height="11" rx="5.5" fill={g(u, "ink")} />
        <rect x={r - 6} y="-9" width="12" height="18" rx="3" fill={g(u, "butter")} />
      </g>
      <circle cx={x} cy={y} r={r} fill="#fff" />
      <g clipPath={`url(#${u}-${id})`}>{children}</g>
      <circle cx={x} cy={y} r={r} fill={T.glass[1]} opacity="0.25" />
      <circle cx={x} cy={y} r={r + 3} fill="none" stroke={T.purple[2]} strokeWidth="8" />
      <circle cx={x} cy={y} r={r + 3} fill="none" stroke={T.purple[1]} strokeWidth="5" />
      <path d={`M${x - r * 0.75} ${y - r * 0.15} a${r * 0.78} ${r * 0.78} 0 0 1 ${r * 0.6} ${-r * 0.6}`} stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.9" />
    </g>
  );
}

/** Crown. */
export function Crown({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  const u = useU();
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-22 10 L-26 -14 L-12 -2 L0 -20 L12 -2 L26 -14 L22 10 Z" fill={T.butter[2]} transform="translate(2 3)" />
      <path d="M-22 10 L-26 -14 L-12 -2 L0 -20 L12 -2 L26 -14 L22 10 Z" fill={g(u, "butter")} />
      <rect x="-23" y="6" width="46" height="8" rx="3" fill={T.butter[2]} />
      {[-26, 0, 26].map((cx, i) => (
        <circle key={cx} cx={cx} cy={i === 1 ? -20 : -14} r="4" fill={g(u, "pink-ball")} />
      ))}
      <circle cx="0" cy="1" r="4" fill={g(u, "sky-ball")} />
      <path d="M-20 -8 l4 12" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />
    </g>
  );
}

/** Stopwatch; the hand sweeps once a loop. */
export function Stopwatch({ x, y, r = 26, tone = "mint" as Tone }: { x: number; y: number; r?: number; tone?: Tone }) {
  const u = useU();
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-6" y={-r - 12} width="12" height="9" rx="3" fill={g(u, tone)} />
      <rect x={r * 0.55} y={-r - 2} width="9" height="7" rx="2" fill={T[tone][2]} transform={`rotate(40 ${r * 0.6} ${-r})`} />
      <circle r={r + 4} fill={T[tone][2]} cx="2" cy="3" />
      <circle r={r + 4} fill={g(u, `${tone}-ball`)} />
      <circle r={r - 1} fill="#fff" />
      <path d={`M0 0 L0 ${-r + 4} A${r - 4} ${r - 4} 0 0 1 ${(r - 4) * 0.87} ${-(r - 4) * 0.5} Z`} fill={T[tone][0]} />
      {Array.from({ length: 12 }, (_, i) => (
        <line key={i} x1="0" y1={-r + 3} x2="0" y2={-r + (i % 3 ? 6 : 9)} stroke={T.ink[0]} strokeWidth="2" strokeLinecap="round" transform={`rotate(${i * 30})`} />
      ))}
      <g className="ca-sweep">
        <line x1="0" y1="4" x2="0" y2={-r + 8} stroke={T.pink[2]} strokeWidth="3" strokeLinecap="round" />
      </g>
      <circle r="4" fill={INK} />
      <path d={`M${-r * 0.7} ${-r * 0.35} a${r * 0.8} ${r * 0.8} 0 0 1 ${r * 0.5} ${-r * 0.45}`} stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.8" />
    </g>
  );
}

/** Fuel pump with a hose and a gauge (needle `level` 0..1). */
export function Pump({ x, y, s = 1, level = 0.8 }: { x: number; y: number; s?: number; level?: number }) {
  const u = useU();
  const a = -70 + level * 140;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-20" y="-40" width="44" height="76" rx="10" fill={T.pink[2]} />
      <rect x="-22" y="-43" width="44" height="76" rx="10" fill={g(u, "pink")} />
      <rect x="-15" y="-35" width="30" height="24" rx="6" fill="#fff" />
      <path d="M-10 -15 a10 10 0 0 1 20 0" fill="none" stroke={T.grey[1]} strokeWidth="4" />
      <path d="M2 -24 a10 10 0 0 1 8 9" fill="none" stroke={T.pink[1]} strokeWidth="4" />
      <g transform="translate(0 -15)">
        <g transform={`rotate(${a})`}>
          <g className="ca-wobble">
            <line x1="0" y1="0" x2="0" y2="-11" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          </g>
        </g>
        <circle r="2.4" fill={INK} />
      </g>
      <rect x="-26" y="30" width="52" height="8" rx="3" fill={T.ink[1]} />
      <path d="M22 -20 q16 0 16 18 v30 q0 8 -8 8" fill="none" stroke={T.ink[1]} strokeWidth="5" strokeLinecap="round" />
      <path d="M-18 -39 h10 l-10 24 z" fill="#fff" opacity="0.3" />
    </g>
  );
}

/** Billboard sign on two posts; `crack` splits it. */
export function Billboard({ x, y, w = 150, h = 60, text, crack = false }: { x: number; y: number; w?: number; h?: number; text: string; crack?: boolean }) {
  const u = useU();
  const mid = x;
  const crackPath = `M${mid - 4} ${y - h / 2} L${mid + 6} ${y - 8} L${mid - 6} ${y + 4} L${mid + 4} ${y + h / 2}`;
  return (
    <g>
      <rect x={x - w * 0.32} y={y + h / 2 - 4} width="9" height="44" rx="3" fill={T.wood[2]} />
      <rect x={x + w * 0.28} y={y + h / 2 - 4} width="9" height="44" rx="3" fill={T.wood[2]} />
      <g className={crack ? "ca-split-l" : undefined}>
        <clipPath id={`${u}-bbl`}>
          <path d={`M${x - w / 2 - 6} ${y - h / 2 - 6} H${mid - 4} L${mid + 6} ${y - 8} L${mid - 6} ${y + 4} L${mid + 4} ${y + h / 2 + 6} H${x - w / 2 - 6} Z`} />
        </clipPath>
        <g clipPath={crack ? `url(#${u}-bbl)` : undefined}>
          <Board x={x} y={y} w={w} h={h} text={text} />
        </g>
      </g>
      {crack && (
        <g className="ca-split-r">
          <clipPath id={`${u}-bbr`}>
            <path d={`M${x + w / 2 + 6} ${y - h / 2 - 6} H${mid - 4} L${mid + 6} ${y - 8} L${mid - 6} ${y + 4} L${mid + 4} ${y + h / 2 + 6} H${x + w / 2 + 6} Z`} />
          </clipPath>
          <g clipPath={`url(#${u}-bbr)`}>
            <Board x={x} y={y} w={w} h={h} text={text} />
          </g>
        </g>
      )}
      {crack && <path d={crackPath} stroke={INK} strokeWidth="2.2" fill="none" strokeLinejoin="round" opacity="0.8" />}
    </g>
  );
}
function Board({ x, y, w, h, text }: { x: number; y: number; w: number; h: number; text: string }) {
  const u = useU();
  return (
    <g>
      <rect x={x - w / 2 + 3} y={y - h / 2 + 5} width={w} height={h} rx="12" fill={T.butter[2]} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx="12" fill={g(u, "butter")} />
      <rect x={x - w / 2 + 6} y={y - h / 2 + 6} width={w - 12} height={h - 12} rx="8" fill="#fff" />
      {Array.from({ length: 9 }, (_, i) => (
        <circle key={i} cx={x - w / 2 + 10 + (i * (w - 20)) / 8} cy={y - h / 2 + 3} r="2" fill="#fff" className="ca-blink" style={{ animationDelay: `${i * 0.15}s` }} />
      ))}
      <text x={x} y={y + 5} textAnchor="middle" fontSize="15" fontWeight="900" fill={INK}>
        {text}
      </text>
    </g>
  );
}

/** Theatre-style face mask with eye holes; `crack` puts a crack through it. */
export function Mask({ x, y, s = 1, crack = false }: { x: number; y: number; s?: number; crack?: boolean }) {
  const u = useU();
  const face = "M-30 -14 Q-30 -26 0 -24 Q30 -26 30 -14 Q30 8 14 14 Q4 18 0 10 Q-4 18 -14 14 Q-30 8 -30 -14 Z";
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d={face} fill={T.lilac[2]} transform="translate(2 3)" />
      <path d={face} fill={g(u, "lilac")} />
      <ellipse cx="-13" cy="-8" rx="8" ry="5" fill={INK} />
      <ellipse cx="13" cy="-8" rx="8" ry="5" fill={INK} />
      <circle cx="-11" cy="-9" r="1.6" fill="#fff" />
      <circle cx="15" cy="-9" r="1.6" fill="#fff" />
      <path d="M-24 -18 q10 -5 22 -4" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.8" />
      <path d="M30 -12 q14 -2 18 6" stroke={T.pink[1]} strokeWidth="3" fill="none" strokeLinecap="round" />
      {crack && <path d="M2 -24 L-2 -14 L5 -6 L-1 4 L3 12" stroke={INK} strokeWidth="2" fill="none" strokeLinejoin="round" />}
    </g>
  );
}

/** Trophy cup on a stepped base. */
export function Trophy({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  const u = useU();
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-30 -36 q-22 0 -16 22 q4 12 18 12" fill="none" stroke={T.butter[2]} strokeWidth="7" />
      <path d="M30 -36 q22 0 16 22 q-4 12 -18 12" fill="none" stroke={T.butter[2]} strokeWidth="7" />
      <path d="M-30 -42 H30 V-22 Q30 6 0 10 Q-30 6 -30 -22 Z" fill={g(u, "butter")} />
      <path d="M14 -42 H30 V-22 Q30 6 0 10 Q20 0 14 -42 Z" fill={T.butter[2]} opacity="0.55" />
      <ellipse cx="0" cy="-42" rx="30" ry="5" fill={T.butter[0]} />
      <path d={starPath(0, -18, 10)} fill="#fff" opacity="0.95" />
      <rect x="-5" y="8" width="10" height="14" fill={T.butter[2]} />
      <rect x="-20" y="22" width="40" height="10" rx="3" fill={g(u, "purple")} />
      <rect x="-26" y="31" width="52" height="12" rx="4" fill={T.purple[2]} />
      <rect x="-28" y="29" width="52" height="12" rx="4" fill={g(u, "purple")} />
      <path d="M-22 -36 v16" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.75" />
    </g>
  );
}

/** A dark swirl hole (where wrongly-sent money goes). */
export function Void({ x, y, r = 34 }: { x: number; y: number; r?: number }) {
  const u = useU();
  return (
    <g transform={`translate(${x} ${y})`}>
      <radialGradient id={`${u}-void`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#0d0820" />
        <stop offset="0.7" stopColor="#2a1f4c" />
        <stop offset="1" stopColor={T.lilac[2]} />
      </radialGradient>
      <ellipse rx={r + 6} ry={(r + 6) * 0.38} fill={T.lilac[1]} opacity="0.5" />
      <ellipse rx={r} ry={r * 0.34} fill={`url(#${u}-void)`} />
      <g transform="scale(1 0.34)"><g className="ca-spin-slow">
        <path d={`M${-r * 0.7} 0 a${r * 0.7} ${r * 0.7} 0 0 1 ${r * 1.1} ${-r * 0.4}`} stroke={T.lilac[1]} strokeWidth="5" fill="none" opacity="0.6" strokeLinecap="round" />
        <path d={`M${r * 0.6} ${r * 0.2} a${r * 0.5} ${r * 0.5} 0 0 1 ${-r * 0.8} ${r * 0.3}`} stroke={T.lilac[1]} strokeWidth="4" fill="none" opacity="0.5" strokeLinecap="round" />
      </g></g>
    </g>
  );
}

/** Book, open in 3/4. */
export function Book({ x, y, s = 1, tone = "sky" as Tone }: { x: number; y: number; s?: number; tone?: Tone }) {
  const u = useU();
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-34 -16 Q-16 -24 0 -16 Q16 -24 34 -16 V18 Q16 10 0 18 Q-16 10 -34 18 Z" fill={T[tone][2]} transform="translate(0 5)" />
      <path d="M-32 -18 Q-16 -26 0 -18 V16 Q-16 8 -32 16 Z" fill="#fff" />
      <path d="M32 -18 Q16 -26 0 -18 V16 Q16 8 32 16 Z" fill={T.cream[1]} />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <path d={`M-26 ${-12 + i * 7} q11 -4 21 0`} stroke={T.grey[2]} strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d={`M5 ${-12 + i * 7} q11 -4 21 0`} stroke={T.grey[2]} strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>
      ))}
      <path d="M0 -18 V16" stroke={T.grey[2]} strokeWidth="1.5" />
      <rect x="18" y="-26" width="7" height="16" fill={g(u, "pink")} />
    </g>
  );
}

/** Game pad. */
export function GamePad({ x, y, s = 1, tone = "sky" as Tone }: { x: number; y: number; s?: number; tone?: Tone }) {
  const u = useU();
  const body = "M-26 -10 q0 -8 10 -8 h32 q10 0 10 8 l6 18 q3 10 -6 10 q-6 0 -10 -8 h-32 q-4 8 -10 8 q-9 0 -6 -10 z";
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d={body} fill={T[tone][2]} transform="translate(2 3)" />
      <path d={body} fill={g(u, tone)} />
      <path d="M-18 -3 h10 M-13 -8 v10" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="12" cy="-6" r="3" fill={T.butter[1]} />
      <circle cx="19" cy="-1" r="3" fill={T.pink[1]} />
      <path d="M-20 -14 h20" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />
    </g>
  );
}

/** Framed picture (a one-of-a-kind item). */
export function Frame({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  const u = useU();
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-22" y="-20" width="46" height="44" rx="6" fill={T.wood[2]} />
      <rect x="-24" y="-22" width="46" height="44" rx="6" fill={g(u, "wood")} />
      <rect x="-18" y="-16" width="34" height="32" rx="3" fill={T.sky[0]} />
      <circle cx="8" cy="-6" r="5" fill={T.butter[1]} />
      <path d="M-18 16 L-6 0 L2 8 L8 2 L16 12 V16 Z" fill={T.mint[1]} />
    </g>
  );
}

/** A beam balance; `tilt` in degrees (positive = right pan drops). Pans hold children via `left` / `right`. */
export function Balance({ x, y, tilt = 0, left, right, w = 170 }: { x: number; y: number; tilt?: number; left?: ReactNode; right?: ReactNode; w?: number }) {
  const u = useU();
  const hw = w / 2;
  const rad = (tilt * Math.PI) / 180;
  const ly = -Math.sin(rad) * hw;
  const ry = Math.sin(rad) * hw;
  const pan = (px: number, py: number, kids: ReactNode, tone: Tone) => (
    <g transform={`translate(${px} ${py})`}>
      <path d="M-22 0 L0 -36 L22 0" stroke={T.ink[0]} strokeWidth="1.6" fill="none" opacity="0.7" transform="translate(0 -2)" />
      <g transform="translate(0 -6)">{kids}</g>
      <path d="M-32 0 H32 Q28 16 0 16 Q-28 16 -32 0 Z" fill={g(u, tone)} />
      <ellipse cx="0" cy="0" rx="32" ry="4" fill={T[tone][0]} />
    </g>
  );
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-30 62 H30 L24 52 H-24 Z" fill={T.ink[2]} />
      <path d="M-5 -4 H5 L10 54 H-10 Z" fill={g(u, "ink")} />
      <g className="ca-rock">
        <rect x={-hw - 4} y="-5" width={w + 8} height="9" rx="4.5" fill={g(u, "ink")} transform={`rotate(${tilt})`} />
        {pan(-hw * Math.cos(rad), ly + 36, left, "sky")}
        {pan(hw * Math.cos(rad), ry + 36, right, "peach")}
      </g>
      <circle r="8" fill={g(u, "butter-ball")} />
    </g>
  );
}

/** Small spark burst (pops in a loop). */
export function Spark({ x, y, s = 1, tone = "butter" as Tone, delay = 0 }: { x: number; y: number; s?: number; tone?: Tone; delay?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d={starPath(0, 0, 7)} fill={T[tone][1]} className="ca-twinkle-pop" style={{ animationDelay: `${delay}s` }} />
    </g>
  );
}
