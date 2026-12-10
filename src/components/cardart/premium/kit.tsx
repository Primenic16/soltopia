// Premium illustration kit for lesson-card pictures (owner, 2026-12-10: "make high quality shit here").
// House rules for every object:
//  - light from the top-left: each colour has three tones (light, base, shade) as a vertical gradient,
//    a darker shade on the right/bottom faces, a white highlight on the top-left edge;
//  - no outlines: detail lines are 2px in the object's own shade colour;
//  - shadows are soft and long, falling down-right onto a ground ellipse;
//  - palette: purple, mint, butter, pink, sky, cream, ink, tinted by the world colour.
// Every <svg> gets its own id prefix (`u`) so gradients and filters never collide on a page.
import type { ReactNode } from "react";
import { createContext, useContext } from "react";

export const T = {
  purple: ["#c7a6ff", "#9945ff", "#6526d6"],
  mint: ["#9dffd8", "#22e39a", "#0a9e65"],
  butter: ["#fff3b0", "#ffd447", "#e3a500"],
  pink: ["#ffc2d6", "#ff6b9a", "#d23c6f"],
  sky: ["#bfe6ff", "#4fb8ff", "#1f78c8"],
  cream: ["#ffffff", "#f4effc", "#d8cdee"],
  ink: ["#4a4166", "#2a2342", "#16112a"],
  wood: ["#f5c79a", "#e09a5f", "#b86d35"],
  grey: ["#f2eff8", "#d9d3e6", "#aea5c4"],
  peach: ["#ffe3cc", "#ffaa70", "#e0773a"],
  lilac: ["#f1e8ff", "#c7a8ff", "#9372e0"],
  glass: ["#ffffff", "#e7f4ff", "#b9d9f2"],
} as const;
export type Tone = keyof typeof T;
export const INK = "#1b1530";

const Uid = createContext("ca");
/** The current picture's id prefix. */
export const useU = () => useContext(Uid);
export const g = (u: string, name: string) => `url(#${u}-${name})`;

/** Shared defs: tone gradients, soft shadow, glow, sheen. */
function Defs({ u }: { u: string }) {
  return (
    <defs>
      {(Object.keys(T) as Tone[]).map((k) => (
        <g key={k}>
          <linearGradient id={`${u}-${k}`} x1="0" y1="0" x2="0.35" y2="1">
            <stop offset="0" stopColor={T[k][0]} />
            <stop offset="0.45" stopColor={T[k][1]} />
            <stop offset="1" stopColor={T[k][1]} />
          </linearGradient>
          <linearGradient id={`${u}-${k}-side`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor={T[k][2]} />
            <stop offset="0.5" stopColor={T[k][1]} stopOpacity="0.9" />
            <stop offset="1" stopColor={T[k][2]} />
          </linearGradient>
          <radialGradient id={`${u}-${k}-ball`} cx="0.35" cy="0.3" r="0.75">
            <stop offset="0" stopColor={T[k][0]} />
            <stop offset="0.55" stopColor={T[k][1]} />
            <stop offset="1" stopColor={T[k][2]} />
          </radialGradient>
        </g>
      ))}
      <linearGradient id={`${u}-world`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="var(--w-soft, #efe6ff)" />
        <stop offset="1" stopColor="var(--w-main, #9945ff)" stopOpacity="0.35" />
      </linearGradient>
      <linearGradient id={`${u}-worldobj`} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0.5" />
        <stop offset="0.35" stopColor="var(--w-main, #9945ff)" />
        <stop offset="1" stopColor="var(--w-deep, #6b2fd1)" />
      </linearGradient>
      <linearGradient id={`${u}-sheen`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0.75" />
        <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={`${u}-screen`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3b2f63" />
        <stop offset="1" stopColor="#1b1530" />
      </linearGradient>
      <radialGradient id={`${u}-glow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#fff" stopOpacity="0.9" />
        <stop offset="0.4" stopColor="var(--w-main, #9945ff)" stopOpacity="0.35" />
        <stop offset="1" stopColor="var(--w-main, #9945ff)" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${u}-mintglow`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#c9ffe8" stopOpacity="1" />
        <stop offset="0.5" stopColor="#22e39a" stopOpacity="0.35" />
        <stop offset="1" stopColor="#22e39a" stopOpacity="0" />
      </radialGradient>
      <filter id={`${u}-soft`} x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="5" />
      </filter>
      <filter id={`${u}-lift`} x="-30%" y="-30%" width="160%" height="170%">
        <feDropShadow dx="3" dy="7" stdDeviation="5" floodColor="#2a1a5e" floodOpacity="0.2" />
      </filter>
      <filter id={`${u}-liftsm`} x="-30%" y="-30%" width="160%" height="170%">
        <feDropShadow dx="1.5" dy="3" stdDeviation="2.5" floodColor="#2a1a5e" floodOpacity="0.22" />
      </filter>
    </defs>
  );
}

/** The canvas (320 × 180): world-tinted backdrop blob, sparkle dots, then the scene. */
export function Canvas({ u, label, children, blob = "center" }: { u: string; label: string; children: ReactNode; blob?: "center" | "left" | "right" | "none" }) {
  const bx = blob === "left" ? 120 : blob === "right" ? 200 : 160;
  return (
    <svg viewBox="0 0 320 180" className="ca ca--p" role="img" aria-label={label} preserveAspectRatio="xMidYMid meet">
      <Defs u={u} />
      <rect width="320" height="180" fill="var(--w-soft, #efe6ff)" />
      {blob !== "none" && (
        <path
          d={`M${bx - 112} 96 C${bx - 118} 40 ${bx - 60} 14 ${bx - 6} 20 C${bx + 56} 26 ${bx + 118} 30 ${bx + 116} 88 C${bx + 114} 146 ${bx + 52} 168 ${bx - 8} 164 C${bx - 72} 160 ${bx - 106} 146 ${bx - 112} 96 Z`}
          fill={g(u, "world")}
          opacity="0.9"
        />
      )}
      <circle cx="30" cy="30" r="3" fill="#fff" opacity="0.8" />
      <circle cx="292" cy="40" r="2.2" fill="#fff" opacity="0.7" />
      <circle cx="270" cy="150" r="3.2" fill="#fff" opacity="0.6" />
      <circle cx="44" cy="146" r="2" fill="#fff" opacity="0.7" />
      <Uid.Provider value={u}>{children}</Uid.Provider>
    </svg>
  );
}

/** A soft long shadow on the ground under an object (falls down-right). */
export function Ground({ x, y, w, o = 0.22 }: { x: number; y: number; w: number; o?: number }) {
  const u = useU();
  return <ellipse cx={x + w * 0.1} cy={y} rx={w / 2} ry={Math.max(4, w / 9)} fill="#2a1a5e" opacity={o} filter={g(u, "soft")} />;
}

/** 3/4-view coin with real thickness, ridged edge, rim, glyph and a highlight. */
export function Coin({ x, y, r = 24, tone = "butter", glyph = "star", tilt = 0.42, edge = 0.34 }: { x: number; y: number; r?: number; tone?: Tone; glyph?: "star" | "sol" | "$" | "T" | "none" | "1" | "B"; tilt?: number; edge?: number }) {
  const u = useU();
  const ry = r * tilt;
  const th = r * edge;
  const [l, b, s] = T[tone];
  const ridges = Array.from({ length: 13 }, (_, i) => -r + ((i + 0.5) * (2 * r)) / 13);
  const ink = tone === "purple" || tone === "ink" ? "#fff" : s;
  return (
    <g>
      {/* edge */}
      <path d={`M${x - r} ${y} v${th} a${r} ${ry} 0 0 0 ${2 * r} 0 v${-th} Z`} fill={g(u, `${tone}-side`)} />
      {ridges.map((dx, i) => {
        const yy = y + ry * Math.sqrt(Math.max(0, 1 - (dx / r) ** 2));
        return <line key={i} x1={x + dx} y1={yy + 1} x2={x + dx} y2={yy + th - 1} stroke={s} strokeWidth="1.4" opacity="0.55" />;
      })}
      {/* face */}
      <ellipse cx={x} cy={y} rx={r} ry={ry} fill={b} />
      <ellipse cx={x} cy={y} rx={r} ry={ry} fill={g(u, `${tone}-ball`)} />
      <ellipse cx={x} cy={y + ry * 0.04} rx={r * 0.78} ry={ry * 0.78} fill="none" stroke={s} strokeWidth="2" opacity="0.45" />
      <ellipse cx={x} cy={y - ry * 0.04} rx={r * 0.78} ry={ry * 0.78} fill="none" stroke={l} strokeWidth="1.4" opacity="0.8" />
      <g transform={`translate(${x} ${y}) scale(1 ${tilt * 1.9})`}>
        {glyph === "star" && <path d={starPath(0, 0, r * 0.36)} fill={ink} opacity="0.8" />}
        {glyph === "sol" && <SolMark s={r / 26} fill={ink} />}
        {(glyph === "$" || glyph === "T" || glyph === "1" || glyph === "B") && (
          <text x="0" y={r * 0.28} textAnchor="middle" fontSize={r * 0.8} fontWeight="900" fill={ink} opacity="0.85">
            {glyph}
          </text>
        )}
      </g>
      {/* highlight */}
      <path d={`M${x - r * 0.72} ${y - ry * 0.3} A${r * 0.8} ${ry * 0.8} 0 0 1 ${x - r * 0.05} ${y - ry * 0.82}`} fill="none" stroke="#fff" strokeWidth={Math.max(1.6, r * 0.09)} strokeLinecap="round" opacity="0.85" />
    </g>
  );
}

/** A stack of coins seen in 3/4. */
export function CoinStack({ x, y, n = 5, r = 22, tone = "butter" as Tone, glyph = "star" as "star" | "sol" | "$" }: { x: number; y: number; n?: number; r?: number; tone?: Tone; glyph?: "star" | "sol" | "$" }) {
  return (
    <g>
      {Array.from({ length: n }, (_, i) => (
        <Coin key={i} x={x} y={y - i * r * 0.32} r={r} tone={tone} glyph={i === n - 1 ? glyph : "none"} edge={0.3} />
      ))}
    </g>
  );
}

/** Our own flat Solana mark (three slanted bars). */
export function SolMark({ s = 1, fill = "#fff" }: { s?: number; fill?: string }) {
  const bar = (dy: number, dir: 1 | -1) => (dir === 1 ? `M-8 ${dy - 3} H12 L8 ${dy + 3} H-12 Z` : `M-12 ${dy - 3} H8 L12 ${dy + 3} H-8 Z`);
  return (
    <g transform={`scale(${s})`} fill={fill}>
      <path d={bar(-8, 1)} />
      <path d={bar(0, -1)} />
      <path d={bar(8, 1)} />
    </g>
  );
}

export function starPath(cx: number, cy: number, r: number) {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 ? r * 0.46 : r;
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(2)},${(cy + rr * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join(" L")} Z`;
}

/** Rounded slab with a visible thickness (top face + front edge), for tiles, cards, plinths. */
export function Slab({ x, y, w, h, d = 8, tone = "cream", r = 12, children }: { x: number; y: number; w: number; h: number; d?: number; tone?: Tone; r?: number; children?: ReactNode }) {
  const u = useU();
  return (
    <g>
      <rect x={x} y={y + d} width={w} height={h} rx={r} fill={T[tone][2]} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill={g(u, tone)} />
      <rect x={x + 3} y={y + 2} width={w - 6} height={Math.min(10, h / 3)} rx={Math.min(r, 6)} fill="#fff" opacity="0.35" />
      {children}
    </g>
  );
}

/** Isometric cube (block): top, left, right faces in three tones. */
export function Cube({ x, y, s = 30, tone = "purple" as Tone, children }: { x: number; y: number; s?: number; tone?: Tone; children?: ReactNode }) {
  const u = useU();
  const h = s * 0.58;
  return (
    <g>
      <path d={`M${x} ${y} L${x + s} ${y + h} L${x} ${y + 2 * h} L${x - s} ${y + h} Z`} fill={T[tone][0]} />
      <path d={`M${x - s} ${y + h} L${x} ${y + 2 * h} V${y + 2 * h + s} L${x - s} ${y + h + s} Z`} fill={g(u, tone)} />
      <path d={`M${x + s} ${y + h} L${x} ${y + 2 * h} V${y + 2 * h + s} L${x + s} ${y + h + s} Z`} fill={T[tone][2]} />
      <path d={`M${x - s + 4} ${y + h} L${x} ${y + 4}`} stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
      {children}
    </g>
  );
}

/** A ledger page: header band, rows of entries with amounts and ticks. */
export function Ledger({ x, y, w = 70, h = 84, rows = 4, hl = -1, tone = "purple" as Tone, tilt = 0 }: { x: number; y: number; w?: number; h?: number; rows?: number; hl?: number; tone?: Tone; tilt?: number }) {
  const u = useU();
  return (
    <g transform={tilt ? `rotate(${tilt} ${x + w / 2} ${y + h / 2})` : undefined} filter={g(u, "liftsm")}>
      <rect x={x} y={y} width={w} height={h} rx="8" fill="#fff" />
      <rect x={x} y={y} width={w} height="16" rx="8" fill={g(u, tone)} />
      <rect x={x} y={y + 8} width={w} height="8" fill={T[tone][1]} />
      <circle cx={x + 9} cy={y + 8} r="2.6" fill="#fff" opacity="0.85" />
      <rect x={x + 16} y={y + 6} width={w * 0.4} height="4" rx="2" fill="#fff" opacity="0.8" />
      {Array.from({ length: rows }, (_, i) => {
        const ry = y + 24 + i * ((h - 30) / rows);
        return (
          <g key={i}>
            {i === hl && <rect x={x + 3} y={ry - 4} width={w - 6} height={(h - 30) / rows} rx="4" fill={T.mint[0]} className="ca-hl" />}
            <circle cx={x + 10} cy={ry + 2} r="3.2" fill={T[i % 2 ? "pink" : "sky"][1]} opacity="0.9" />
            <rect x={x + 17} y={ry} width={w * 0.38} height="4" rx="2" fill={T.grey[2]} />
            <rect x={x + w - 22} y={ry} width="14" height="4" rx="2" fill={T.ink[0]} opacity="0.6" />
          </g>
        );
      })}
    </g>
  );
}

/** Pill label in the house style (white, soft shadow), kept on the canvas. */
export function Tag({ x, y, text, tone, size = 11 }: { x: number; y: number; text: string; tone?: Tone; size?: number }) {
  const u = useU();
  const w = text.length * size * 0.56 + size * 1.7;
  const h = size * 2.1;
  x = Math.min(Math.max(x, w / 2 + 6), 320 - w / 2 - 6);
  const bg = tone ? g(u, tone) : "#fff";
  const fg = tone === "purple" || tone === "ink" || tone === "pink" ? "#fff" : INK;
  return (
    <g filter={g(u, "liftsm")}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} fill={bg} />
      <text x={x} y={y + size * 0.36} textAnchor="middle" fontSize={size} fontWeight="800" fill={fg}>
        {text}
      </text>
    </g>
  );
}

/** Phone in 3/4: body with thickness, glass screen, notch, sheen. Children are drawn on the screen (0,0 = screen top-left, 30 × 50). */
export function Phone({ x, y, s = 1, children, tone = "ink" as Tone }: { x: number; y: number; s?: number; children?: ReactNode; tone?: Tone }) {
  const u = useU();
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-19" y="-30" width="40" height="66" rx="9" fill={T[tone][2]} />
      <rect x="-21" y="-33" width="40" height="66" rx="9" fill={g(u, tone)} />
      <rect x="-17" y="-28" width="32" height="54" rx="5" fill={g(u, "screen")} />
      <g transform="translate(-16 -26)">{children}</g>
      <rect x="-6" y="-31" width="10" height="3" rx="1.5" fill="#000" opacity="0.5" />
      <path d="M-17 -28 h14 l-14 26 z" fill={g(u, "sheen")} opacity="0.5" />
    </g>
  );
}

/** Laptop in 3/4. Screen area 56 × 34 starting at (-28,-40). */
export function Laptop({ x, y, s = 1, children }: { x: number; y: number; s?: number; children?: ReactNode }) {
  const u = useU();
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-33" y="-45" width="66" height="44" rx="6" fill={g(u, "ink")} />
      <rect x="-29" y="-41" width="58" height="36" rx="3" fill={g(u, "screen")} />
      <g transform="translate(-28 -40)">{children}</g>
      <path d="M-29 -41 h20 l-20 30 z" fill={g(u, "sheen")} opacity="0.4" />
      <path d="M-40 0 H40 L34 7 H-34 Z" fill={g(u, "grey")} />
      <path d="M-40 0 H40 L34 7 H-34 Z" fill="none" stroke={T.grey[2]} strokeWidth="1" />
      <rect x="-8" y="0.5" width="16" height="2.5" rx="1.2" fill={T.grey[2]} />
    </g>
  );
}

/** Server tower with status lights. */
export function Server({ x, y, s = 1, on = true }: { x: number; y: number; s?: number; on?: boolean }) {
  const u = useU();
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-16" y="-40" width="34" height="62" rx="6" fill={T.ink[2]} />
      <rect x="-18" y="-42" width="34" height="62" rx="6" fill={g(u, "ink")} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x="-13" y={-36 + i * 18} width="24" height="13" rx="3" fill="#3a3158" />
          <circle cx="-7" cy={-29.5 + i * 18} r="2.4" fill={on ? T.mint[1] : T.grey[2]} className={on ? "ca-blink" : undefined} style={{ animationDelay: `${i * 0.4}s` }} />
          <rect x="-2" y={-31 + i * 18} width="10" height="3" rx="1.5" fill="#5b5180" />
        </g>
      ))}
      <path d="M-18 -42 h12 l-12 22 z" fill={g(u, "sheen")} opacity="0.35" />
    </g>
  );
}

/** Wallet in 3/4: leather body with stitching, flap with strap and snap, card peeking. */
export function Wallet({ x, y, s = 1, tone = "worldobj" as Tone | "worldobj", card = true }: { x: number; y: number; s?: number; tone?: Tone | "worldobj"; card?: boolean }) {
  const u = useU();
  const body = tone === "worldobj" ? g(u, "worldobj") : g(u, tone);
  const shade = tone === "worldobj" ? "var(--w-deep, #6b2fd1)" : T[tone][2];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {card && (
        <g transform="rotate(-8)">
          <rect x="-30" y="-44" width="44" height="30" rx="5" fill={g(u, "mint")} />
          <rect x="-26" y="-38" width="12" height="8" rx="2" fill={T.butter[1]} />
        </g>
      )}
      <rect x="-46" y="-28" width="92" height="64" rx="14" fill={shade} />
      <rect x="-48" y="-32" width="92" height="64" rx="14" fill={body} />
      <rect x="-42" y="-26" width="80" height="52" rx="10" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.6" strokeDasharray="4 3" />
      {/* strap + snap */}
      <path d="M14 -16 H48 a8 8 0 0 1 8 8 v12 a8 8 0 0 1 -8 8 H14 a6 6 0 0 1 -6 -6 v-16 a6 6 0 0 1 6 -6 z" fill={shade} />
      <path d="M12 -18 H46 a8 8 0 0 1 8 8 v12 a8 8 0 0 1 -8 8 H12 a6 6 0 0 1 -6 -6 v-16 a6 6 0 0 1 6 -6 z" fill={body} />
      <path d="M14 -14 H44" stroke="#fff" strokeOpacity="0.5" strokeWidth="1.4" strokeDasharray="3 3" />
      <circle cx="40" cy="-4" r="6" fill={g(u, "butter-ball")} />
      <circle cx="38.5" cy="-5.5" r="1.8" fill="#fff" opacity="0.9" />
      <path d="M-44 -24 q20 -8 50 -6" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.45" fill="none" />
    </g>
  );
}

/** Key with a round bow, collar and a cut bit pattern. Points right. */
export function Key({ x, y, s = 1, tone = "butter" as Tone, rot = -20 }: { x: number; y: number; s?: number; tone?: Tone; rot?: number }) {
  const u = useU();
  const [, b, sh] = T[tone];
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <path d="M2 4 H54 V10 H49 V16 H44 V10 H40 V14 H36 V10 H2 Z" fill={sh} />
      <path d="M0 0 H52 V7 H47 V13 H42 V7 H38 V11 H34 V7 H0 Z" fill={g(u, tone)} />
      <rect x="2" y="0.5" width="48" height="2" rx="1" fill="#fff" opacity="0.6" />
      <circle cx="-14" cy="5" r="17" fill={sh} />
      <circle cx="-16" cy="3" r="17" fill={g(u, `${tone}-ball`)} />
      <circle cx="-16" cy="3" r="6.5" fill="var(--w-soft, #efe6ff)" />
      <circle cx="-16" cy="3" r="11.5" fill="none" stroke={b} strokeWidth="2" opacity="0.6" />
      <path d="M-27 -6 a14 14 0 0 1 14 -10" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.8" />
      <rect x="-1" y="-3" width="6" height="13" rx="2" fill={sh} />
    </g>
  );
}

/** Padlock: body with keyhole and a shackle that clicks shut (class ca-click). */
export function Padlock({ x, y, s = 1, tone = "butter" as Tone, open = false }: { x: number; y: number; s?: number; tone?: Tone; open?: boolean }) {
  const u = useU();
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className={open ? undefined : "ca-click"}>
        <path d={open ? "M-12 -4 V-22 a13 13 0 0 1 26 0 V-16" : "M-13 -2 V-18 a13 13 0 0 1 26 0 V-2"} fill="none" stroke={T.grey[2]} strokeWidth="8" strokeLinecap="round" />
        <path d={open ? "M-12 -4 V-22 a13 13 0 0 1 26 0 V-16" : "M-13 -2 V-18 a13 13 0 0 1 26 0 V-2"} fill="none" stroke={T.grey[0]} strokeWidth="3" strokeLinecap="round" transform="translate(-1.5 -1)" />
      </g>
      <rect x="-22" y="-4" width="46" height="38" rx="10" fill={T[tone][2]} />
      <rect x="-24" y="-6" width="46" height="38" rx="10" fill={g(u, tone)} />
      <circle cx="-1" cy="9" r="5" fill={T[tone][2]} />
      <path d="M-3.5 10 h5 l1.5 10 h-8 z" fill={T[tone][2]} />
      <path d="M-20 -1 h14" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
    </g>
  );
}

/** Isometric bank building with columns, pediment and steps. */
export function Bank({ x, y, s = 1, faded = false }: { x: number; y: number; s?: number; faded?: boolean }) {
  const u = useU();
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={faded ? 0.45 : 1}>
      <path d="M-50 34 H52 L48 42 H-46 Z" fill={T.grey[2]} />
      <rect x="-48" y="26" width="98" height="9" rx="2" fill={g(u, "cream")} />
      {[-38, -18, 2, 22, 40].map((cx) => (
        <g key={cx}>
          <rect x={cx - 5} y="-14" width="11" height="40" rx="2" fill={g(u, "cream-side")} />
          <rect x={cx - 4} y="-14" width="3" height="40" fill="#fff" opacity="0.8" />
        </g>
      ))}
      <rect x="-50" y="-20" width="102" height="8" rx="2" fill={g(u, "cream")} />
      <path d="M-54 -20 L1 -50 L56 -20 Z" fill={g(u, "worldobj")} />
      <path d="M-40 -24 L1 -45 L42 -24 Z" fill="#fff" opacity="0.25" />
      <circle cx="1" cy="-31" r="6" fill={g(u, "butter-ball")} />
    </g>
  );
}

/** Speech bubble with a tail; children drawn inside. */
export function Bubble({ x, y, w, h, tail = "left", children, tone = "cream" as Tone }: { x: number; y: number; w: number; h: number; tail?: "left" | "right" | "none"; children?: ReactNode; tone?: Tone }) {
  const u = useU();
  const tx = tail === "left" ? x + 22 : x + w - 22;
  return (
    <g filter={g(u, "lift")}>
      <rect x={x} y={y} width={w} height={h} rx="16" fill={g(u, tone)} />
      {tail !== "none" && <path d={`M${tx - 8} ${y + h - 2} L${tx + (tail === "left" ? -10 : 10)} ${y + h + 14} L${tx + 10} ${y + h - 2} Z`} fill={T[tone][1]} />}
      {children}
    </g>
  );
}

/** Round avatar (no real faces): a soft head-and-shoulders mark in a tone. */
export function Avatar({ x, y, r = 16, tone = "purple" as Tone, skin = "#f3c9a7", mood = "smile" as "smile" | "flat" | "wow" }: { x: number; y: number; r?: number; tone?: Tone; skin?: string; mood?: "smile" | "flat" | "wow" }) {
  const u = useU();
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={g(u, `${tone}-ball`)} />
      <clipPath id={`${u}-av-${x}-${y}`}>
        <circle cx={x} cy={y} r={r} />
      </clipPath>
      <g clipPath={`url(#${u}-av-${x}-${y})`}>
        <ellipse cx={x} cy={y + r * 1.05} rx={r * 0.8} ry={r * 0.55} fill="#fff" opacity="0.85" />
        <circle cx={x} cy={y - r * 0.1} r={r * 0.42} fill={skin} />
      </g>
      <circle cx={x - r * 0.15} cy={y - r * 0.14} r={r * 0.06} fill={INK} />
      <circle cx={x + r * 0.15} cy={y - r * 0.14} r={r * 0.06} fill={INK} />
      {mood === "smile" && <path d={`M${x - r * 0.14} ${y + r * 0.04} q${r * 0.14} ${r * 0.12} ${r * 0.28} 0`} stroke={INK} strokeWidth="1.4" fill="none" strokeLinecap="round" />}
      {mood === "wow" && <circle cx={x} cy={y + r * 0.08} r={r * 0.07} fill={INK} />}
      <path d={`M${x - r * 0.75} ${y - r * 0.45} a${r} ${r} 0 0 1 ${r * 0.6} ${-r * 0.45}`} stroke="#fff" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.7" />
    </g>
  );
}

/** Round badge: tick (mint) or cross (pink), with depth. */
export function Badge({ x, y, r = 11, ok = true }: { x: number; y: number; r?: number; ok?: boolean }) {
  const u = useU();
  const tone: Tone = ok ? "mint" : "pink";
  return (
    <g filter={g(u, "liftsm")}>
      <circle cx={x} cy={y} r={r} fill={g(u, `${tone}-ball`)} />
      {ok ? (
        <path d={`M${x - r * 0.42} ${y} l${r * 0.3} ${r * 0.32} l${r * 0.56} -${r * 0.62}`} fill="none" stroke={ok ? INK : "#fff"} strokeWidth={r * 0.22} strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d={`M${x - r * 0.36} ${y - r * 0.36} L${x + r * 0.36} ${y + r * 0.36} M${x + r * 0.36} ${y - r * 0.36} L${x - r * 0.36} ${y + r * 0.36}`} stroke="#fff" strokeWidth={r * 0.22} strokeLinecap="round" />
      )}
    </g>
  );
}

/** Glowing link between two points (network edges). */
export function Link2({ x1, y1, x2, y2, on = true, flow = false }: { x1: number; y1: number; x2: number; y2: number; on?: boolean; flow?: boolean }) {
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={on ? "var(--w-main, #9945ff)" : T.grey[2]} strokeWidth="5" strokeLinecap="round" opacity={on ? 0.25 : 0.6} />
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={on ? "#fff" : T.grey[1]} strokeWidth="2" strokeLinecap="round" strokeDasharray={on ? (flow ? "3 7" : undefined) : "3 5"} className={flow && on ? "ca-flow" : undefined} opacity="0.95" />
    </g>
  );
}

/** Chart card in the house style: white card, gradient area under a line, "example" tag. */
export function ChartCard({ x, y, w, h, pts, tone = "purple" as Tone, tag = true, children }: { x: number; y: number; w: number; h: number; pts: [number, number][]; tone?: Tone; tag?: boolean; children?: ReactNode }) {
  const u = useU();
  const line = pts.map((p) => p.join(",")).join(" L");
  return (
    <g>
      <g filter={g(u, "lift")}>
        <rect x={x} y={y} width={w} height={h} rx="16" fill="#fff" />
      </g>
      {[0.3, 0.55, 0.8].map((f) => (
        <line key={f} x1={x + 12} y1={y + h * f} x2={x + w - 12} y2={y + h * f} stroke={T.grey[0]} strokeWidth="1.5" />
      ))}
      <linearGradient id={`${u}-area-${tone}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={T[tone][1]} stopOpacity="0.35" />
        <stop offset="1" stopColor={T[tone][1]} stopOpacity="0" />
      </linearGradient>
      <path d={`M${line} L${pts[pts.length - 1][0]},${y + h - 8} L${pts[0][0]},${y + h - 8} Z`} fill={`url(#${u}-area-${tone})`} />
      <path d={`M${line}`} fill="none" stroke={T[tone][2]} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className="ca-draw" pathLength={1} />
      <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="5" fill="#fff" stroke={T[tone][2]} strokeWidth="3" />
      {children}
      {tag && <Tag x={x + w - 30} y={y + 14} text="example" tone="ink" size={8} />}
    </g>
  );
}
