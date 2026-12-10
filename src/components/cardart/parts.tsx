// Small drawing parts shared by the lesson-card scenes (purple Minimal kit, drawn in code).
// Everything sits on a 320 × 180 canvas (16:9, the card art slot).
import type { ReactNode } from "react";

export const K = {
  ink: "#1b1530",
  soft: "#6b6386",
  purple: "#9945ff",
  deep: "#6b2fd1",
  lilac: "#d9c7ff",
  lilacS: "#efe6ff",
  mint: "#14f195",
  mintD: "#0a9e61",
  mintS: "#c9fbe4",
  butter: "#ffe066",
  butterD: "#d9a900",
  butterS: "#fff3c4",
  pink: "#ff5d8f",
  pinkD: "#c8385a",
  pinkS: "#ffd6e3",
  sky: "#4fb8ff",
  skyS: "#dcf0ff",
  white: "#fff",
  grey: "#ece7f5",
  greyD: "#cfc6e2",
};

/** The world's own colours (set by [data-world] on the mission), purple when there is none. */
export const W = { main: "var(--w-main, #9945ff)", deep: "var(--w-deep, #6b2fd1)", soft: "var(--w-soft, #efe6ff)" };

export const FONT = { fontFamily: "inherit", fontWeight: 800 } as const;

/** The canvas: two soft white blobs behind the scene, nothing else. */
export function Frame({ label, children }: { label: string; children: ReactNode }) {
  return (
    <svg viewBox="0 0 320 180" className="ca" role="img" aria-label={label} preserveAspectRatio="xMidYMid meet">
      <circle cx="48" cy="34" r="54" fill="#fff" opacity="0.45" />
      <circle cx="290" cy="160" r="64" fill="#fff" opacity="0.4" />
      {children}
    </svg>
  );
}

export function Shadow({ x, y, w, o = 0.09 }: { x: number; y: number; w: number; o?: number }) {
  return <ellipse cx={x} cy={y} rx={w / 2} ry={Math.max(3, w / 12)} fill={K.ink} opacity={o} />;
}

/** Text pill centred on x, y. */
export function Pill({ x, y, text, fill = K.white, color = K.ink, size = 12 }: { x: number; y: number; text: string; fill?: string; color?: string; size?: number }) {
  const w = text.length * size * 0.56 + size * 1.6;
  const h = size * 2;
  x = Math.min(Math.max(x, w / 2 + 6), 320 - w / 2 - 6); // keep it on the canvas
  return (
    <g>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} fill={fill} />
      <text x={x} y={y + size * 0.36} textAnchor="middle" fontSize={size} fill={color} {...FONT}>
        {text}
      </text>
    </g>
  );
}

export function Label({ x, y, text, size = 12, color = K.ink, anchor = "middle" }: { x: number; y: number; text: string; size?: number; color?: string; anchor?: "start" | "middle" | "end" }) {
  return (
    <text x={x} y={y} textAnchor={anchor} fontSize={size} fill={color} {...FONT}>
      {text}
    </text>
  );
}

/** "example" tag: every chart-like picture is a schematic, not market data. */
export function Example({ x = 286, y = 26 }: { x?: number; y?: number }) {
  return <Pill x={x} y={y} text="example" fill={K.ink} color={K.white} size={10} />;
}

/** The Solana mark in our own flat style: three slanted bars. */
export function SolGlyph({ x, y, s = 1, fill = K.white }: { x: number; y: number; s?: number; fill?: string }) {
  const bar = (dy: number, dir: 1 | -1) =>
    dir === 1 ? `M-8 ${dy - 3} H12 L8 ${dy + 3} H-12 Z` : `M-12 ${dy - 3} H8 L12 ${dy + 3} H-8 Z`;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={fill}>
      <path d={bar(-8, 1)} />
      <path d={bar(0, -1)} />
      <path d={bar(8, 1)} />
    </g>
  );
}

/** A flat coin with a thicker bottom edge. glyph: "sol", "star", "$" or any short text. */
export function Coin({ x, y, r = 22, fill = K.butter, edge = K.butterD, glyph = "star", ink = K.ink }: { x: number; y: number; r?: number; fill?: string; edge?: string; glyph?: string; ink?: string }) {
  return (
    <g>
      <circle cx={x} cy={y + r * 0.16} r={r} fill={edge} />
      <circle cx={x} cy={y} r={r} fill={fill} />
      <circle cx={x} cy={y} r={r * 0.72} fill="none" stroke={edge} strokeWidth={r * 0.08} opacity="0.6" />
      {glyph === "sol" ? (
        <SolGlyph x={x} y={y} s={r / 22} fill={ink} />
      ) : glyph === "star" ? (
        <path d={star(x, y, r * 0.38)} fill={ink} opacity="0.85" />
      ) : glyph ? (
        <text x={x} y={y + r * 0.3} textAnchor="middle" fontSize={r * 0.85} fill={ink} {...FONT}>
          {glyph}
        </text>
      ) : null}
    </g>
  );
}

export function star(cx: number, cy: number, r: number) {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 ? r * 0.45 : r;
    pts.push(`${cx + rr * Math.cos(a)},${cy + rr * Math.sin(a)}`);
  }
  return `M${pts.join(" L")} Z`;
}

/** A rounded card with a darker bottom edge. */
export function Block({ x, y, w, h, fill = K.white, edge = K.greyD, r = 14, children }: { x: number; y: number; w: number; h: number; fill?: string; edge?: string; r?: number; children?: ReactNode }) {
  return (
    <g>
      <rect x={x} y={y + 5} width={w} height={h} rx={r} fill={edge} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill={fill} />
      {children}
    </g>
  );
}

export function Tick({ x, y, s = 14, fill = K.mint }: { x: number; y: number; s?: number; fill?: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={s} fill={fill} />
      <path d={`M${x - s * 0.45} ${y} l${s * 0.32} ${s * 0.34} l${s * 0.6} -${s * 0.66}`} fill="none" stroke={K.ink} strokeWidth={s * 0.22} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

export function Cross({ x, y, s = 14, fill = K.pink }: { x: number; y: number; s?: number; fill?: string }) {
  const d = s * 0.4;
  return (
    <g>
      <circle cx={x} cy={y} r={s} fill={fill} />
      <path d={`M${x - d} ${y - d} L${x + d} ${y + d} M${x + d} ${y - d} L${x - d} ${y + d}`} stroke={K.white} strokeWidth={s * 0.22} strokeLinecap="round" />
    </g>
  );
}

/** Straight arrow with a round-capped shaft and a filled head. */
export function Arrow({ x1, y1, x2, y2, color = K.ink, w = 5, dash }: { x1: number; y1: number; x2: number; y2: number; color?: string; w?: number; dash?: string }) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const hl = w * 2.8;
  const bx = x2 - Math.cos(a) * hl * 0.8;
  const by = y2 - Math.sin(a) * hl * 0.8;
  const p = (ang: number) => `${x2 - Math.cos(a + ang) * hl},${y2 - Math.sin(a + ang) * hl}`;
  return (
    <g>
      <line x1={x1} y1={y1} x2={bx} y2={by} stroke={color} strokeWidth={w} strokeLinecap="round" strokeDasharray={dash} />
      <polygon points={`${x2},${y2} ${p(0.5)} ${p(-0.5)}`} fill={color} strokeLinejoin="round" stroke={color} strokeWidth={w * 0.4} />
    </g>
  );
}

/** One candle. y values are canvas coordinates (smaller = higher price). */
export function Candle({ x, o, c, h, l, w = 16 }: { x: number; o: number; c: number; h: number; l: number; w?: number }) {
  const up = c <= o;
  const fill = up ? K.mint : K.pink;
  const top = Math.min(o, c);
  const bh = Math.max(3, Math.abs(o - c));
  return (
    <g>
      <line x1={x} y1={h} x2={x} y2={l} stroke={up ? K.mintD : K.pinkD} strokeWidth="3" strokeLinecap="round" />
      <rect x={x - w / 2} y={top} width={w} height={bh} rx="3" fill={fill} stroke={up ? K.mintD : K.pinkD} strokeWidth="2" />
    </g>
  );
}

/** White panel for chart schematics, with the "example" tag. */
export function Panel({ children, tag = true }: { children: ReactNode; tag?: boolean }) {
  return (
    <g>
      <rect x="16" y="14" width="288" height="152" rx="18" fill={K.white} />
      {children}
      {tag && <Example />}
    </g>
  );
}

/** Polyline through points as a smooth-ish line. */
export function Line({ pts, color = W.deep, w = 4, dash }: { pts: [number, number][]; color?: string; w?: number; dash?: string }) {
  return <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dash} />;
}

/** A simple person bust (no faces of real people): head + shoulders, any colour. */
export function Person({ x, y, s = 1, fill = W.main, skin = "#f2c7a5" }: { x: number; y: number; s?: number; fill?: string; skin?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-22 30 q0 -26 22 -26 q22 0 22 26 z" fill={fill} />
      <circle cx="0" cy="-10" r="14" fill={skin} />
      <circle cx="-5" cy="-11" r="1.8" fill={K.ink} />
      <circle cx="5" cy="-11" r="1.8" fill={K.ink} />
      <path d="M-4 -4 q4 3 8 0" stroke={K.ink} strokeWidth="1.8" fill="none" strokeLinecap="round" />
    </g>
  );
}
