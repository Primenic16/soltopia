// Small sticker-style props for the island. Origin (0,0) = where the prop touches the ground.
import type { ReactNode } from "react";

export const INK = "#2B1A3D";
const sw = 3;

type P = { x: number; y: number; s?: number; flip?: boolean; children?: ReactNode };
const G = ({ x, y, s = 1, flip, children }: P) => (
  <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${flip ? -s : s} ${s})`}>{children}</g>
);

export function Palm(p: P) {
  return (
    <G {...p}>
      <ellipse cx={4} cy={2} rx={20} ry={5} fill="#000" opacity={0.08} />
      <path d="M-4 0 C -2 -20, 6 -38, 14 -52 L 20 -50 C 12 -36, 6 -18, 5 0 Z" fill="#D99A62" stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
      <path d="M2 -14 l6 1 M5 -27 l6 2 M9 -39 l6 2" stroke={INK} strokeWidth={1.6} strokeLinecap="round" />
      {[
        "M17 -52 C 2 -66, -16 -60, -24 -46 C -10 -54, 4 -54, 17 -52 Z",
        "M17 -52 C 30 -68, 48 -62, 54 -48 C 42 -56, 30 -56, 17 -52 Z",
        "M17 -52 C 8 -74, 20 -84, 32 -80 C 22 -76, 18 -66, 17 -52 Z",
        "M17 -52 C 36 -54, 46 -40, 44 -28 C 38 -40, 28 -48, 17 -52 Z",
        "M17 -52 C -2 -50, -10 -36, -8 -24 C -2 -38, 8 -48, 17 -52 Z",
      ].map((d, i) => (
        <path key={i} d={d} fill={i % 2 ? "#2FCB7E" : "#4BE39A"} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
      ))}
      <circle cx={13} cy={-48} r={4} fill="#A0673E" stroke={INK} strokeWidth={2} />
      <circle cx={21} cy={-47} r={4} fill="#A0673E" stroke={INK} strokeWidth={2} />
    </G>
  );
}

export function Bush(p: P & { color?: string }) {
  const c = p.color ?? "#3FD38B";
  return (
    <G {...p}>
      <path d="M-18 0 C -24 -10, -14 -20, -6 -16 C -4 -26, 10 -26, 12 -16 C 22 -20, 26 -6, 18 0 Z" fill={c} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
      <circle cx={-6} cy={-9} r={2.6} fill="#FF6B8B" stroke={INK} strokeWidth={1.4} />
      <circle cx={8} cy={-12} r={2.6} fill="#FFC94D" stroke={INK} strokeWidth={1.4} />
    </G>
  );
}

export function Flower(p: P & { color?: string }) {
  return (
    <G {...p}>
      {[0, 72, 144, 216, 288].map((r) => (
        <ellipse key={r} cx={0} cy={-5} rx={3.2} ry={5} transform={`rotate(${r})`} fill={p.color ?? "#FF8FB0"} stroke={INK} strokeWidth={1.4} />
      ))}
      <circle r={2.6} fill="#FFC94D" stroke={INK} strokeWidth={1.2} />
    </G>
  );
}

/** Market stall with striped awning */
export function Stall(p: P & { a?: string; b?: string; fruit?: string[] }) {
  const a = p.a ?? "#FF6B8B";
  const b = p.b ?? "#FFFFFF";
  const fruit = p.fruit ?? ["#FF6B8B", "#FFC94D", "#9945FF", "#14F195"];
  return (
    <G {...p}>
      <ellipse cx={0} cy={3} rx={36} ry={6} fill="#000" opacity={0.08} />
      <rect x={-30} y={-24} width={60} height={24} rx={3} fill="#E7B07A" stroke={INK} strokeWidth={sw} />
      <path d="M-30 -14 H30" stroke={INK} strokeWidth={1.6} />
      <rect x={-27} y={-58} width={5} height={36} fill="#C98B5A" stroke={INK} strokeWidth={2} />
      <rect x={22} y={-58} width={5} height={36} fill="#C98B5A" stroke={INK} strokeWidth={2} />
      {/* fruit on the counter */}
      {fruit.map((c, i) => (
        <circle key={i} cx={-20 + i * 13} cy={-28} r={6} fill={c} stroke={INK} strokeWidth={2} />
      ))}
      {/* awning */}
      <path d="M-36 -56 L-28 -74 H28 L36 -56 Z" fill={b} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
      {[-24, -8, 8].map((x) => (
        <path key={x} d={`M${x - 4} -74 H${x + 4} L${x + 6} -56 H${x - 6} Z`} fill={a} />
      ))}
      <path d="M-36 -56 L-28 -74 H28 L36 -56 Z" fill="none" stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
      <path d="M-36 -56 q6 8 12 0 q6 8 12 0 q6 8 12 0 q6 8 12 0 q6 8 12 0 q6 8 12 0" fill={a} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
    </G>
  );
}

export function Crate(p: P & { fruit?: string }) {
  return (
    <G {...p}>
      <rect x={-12} y={-14} width={24} height={14} rx={2} fill="#E7B07A" stroke={INK} strokeWidth={2.4} />
      <circle cx={-5} cy={-16} r={5} fill={p.fruit ?? "#FFC94D"} stroke={INK} strokeWidth={2} />
      <circle cx={5} cy={-16} r={5} fill={p.fruit ?? "#FFC94D"} stroke={INK} strokeWidth={2} />
    </G>
  );
}

export function Umbrella(p: P & { color?: string }) {
  const c = p.color ?? "#FF6B8B";
  return (
    <G {...p}>
      <ellipse cx={0} cy={2} rx={18} ry={4} fill="#000" opacity={0.08} />
      <path d="M0 0 V-38" stroke={INK} strokeWidth={3} />
      <path d="M-24 -34 C -20 -54, 20 -54, 24 -34 Z" fill="#fff" stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
      <path d="M-24 -34 C -20 -54, -6 -52, -8 -34 Z M8 -34 C 6 -52, 20 -54, 24 -34 Z" fill={c} />
      <path d="M-24 -34 C -20 -54, 20 -54, 24 -34 Z" fill="none" stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
    </G>
  );
}

export function Towel(p: P & { color?: string }) {
  return (
    <G {...p}>
      <rect x={-14} y={-6} width={28} height={12} rx={2} fill={p.color ?? "#9945FF"} stroke={INK} strokeWidth={2.2} transform="rotate(-12)" />
      <path d="M-6 -6 V6 M2 -6 V6" stroke="#fff" strokeWidth={2} transform="rotate(-12)" />
    </G>
  );
}

export function LifeguardTower(p: P) {
  return (
    <G {...p}>
      <ellipse cx={0} cy={3} rx={26} ry={5} fill="#000" opacity={0.08} />
      <path d="M-16 0 L-10 -40 M16 0 L10 -40 M-14 -14 L14 -28 M14 -14 L-14 -28" stroke={INK} strokeWidth={3} strokeLinecap="round" />
      <path d="M-16 0 L-10 -40 M16 0 L10 -40" stroke="#fff" strokeWidth={1.4} />
      <rect x={-18} y={-62} width={36} height={22} rx={3} fill="#FF6B8B" stroke={INK} strokeWidth={sw} />
      <rect x={-12} y={-57} width={24} height={9} rx={2} fill="#BFF3FF" stroke={INK} strokeWidth={2} />
      <path d="M-24 -62 L0 -78 L24 -62 Z" fill="#fff" stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
      <path d="M-12 -62 L0 -78 L12 -62 Z" fill="#FFC94D" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
    </G>
  );
}

/** Beach warning flag. red-yellow = lifeguards on duty */
export function Flag(p: P & { top?: string; bottom?: string }) {
  return (
    <G {...p}>
      <path d="M0 0 V-42" stroke={INK} strokeWidth={3} strokeLinecap="round" />
      <path d="M1 -42 L22 -38 L1 -32 Z" fill={p.top ?? "#FF6B8B"} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
      <path d="M1 -32 L22 -28 L1 -24 Z" fill={p.bottom ?? "#FFC94D"} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
    </G>
  );
}

export function Lifebuoy(p: P) {
  return (
    <G {...p}>
      <circle cy={-9} r={9} fill="#fff" stroke={INK} strokeWidth={2.6} />
      <circle cy={-9} r={4} fill="#BFF3FF" stroke={INK} strokeWidth={2} />
      <path d="M-9 -9 h4 M5 -9 h4 M0 -18 v4 M0 -4 v4" stroke="#FF6B8B" strokeWidth={4} />
    </G>
  );
}

export function Lighthouse(p: P) {
  return (
    <G {...p}>
      {/* beam */}
      <path d="M0 -112 L-130 -150 L-130 -96 Z" fill="#FFE68A" opacity={0.55} className="beam" />
      <path d="M0 -112 L120 -140 L120 -92 Z" fill="#FFE68A" opacity={0.4} className="beam" />
      <ellipse cx={0} cy={4} rx={34} ry={7} fill="#000" opacity={0.08} />
      <path d="M-30 0 Q -26 -14 -14 -12 Q -6 -22 6 -14 Q 22 -18 30 0 Z" fill="#C9BCE6" stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
      <path d="M-15 -8 L-10 -92 H10 L15 -8 Z" fill="#fff" stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
      <path d="M-14 -26 L-13 -42 H13 L14 -26 Z M-12 -60 L-11 -76 H11 L12 -60 Z" fill="#FF6B8B" />
      <path d="M-15 -8 L-10 -92 H10 L15 -8 Z" fill="none" stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
      <rect x={-4} y={-20} width={8} height={12} rx={3} fill="#9945FF" stroke={INK} strokeWidth={2} />
      <rect x={-14} y={-98} width={28} height={7} rx={2} fill="#9945FF" stroke={INK} strokeWidth={2.4} />
      <rect x={-9} y={-120} width={18} height={22} rx={3} fill="#FFF3B0" stroke={INK} strokeWidth={2.6} />
      <circle cy={-109} r={5} fill="#FFC94D" stroke={INK} strokeWidth={1.6} />
      <path d="M-13 -120 Q 0 -138 13 -120 Z" fill="#FF6B8B" stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
      <circle cy={-133} r={3} fill="#FFC94D" stroke={INK} strokeWidth={1.6} />
    </G>
  );
}

export function Rock(p: P & { w?: number }) {
  const w = p.w ?? 1;
  return (
    <G {...p}>
      <path d={`M${-16 * w} 0 Q ${-14 * w} -14 ${-2 * w} -14 Q ${12 * w} -16 ${16 * w} 0 Z`} fill="#C9BCE6" stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
      <path d={`M${-6 * w} -10 q 4 -2 8 0`} stroke="#fff" strokeWidth={2} strokeLinecap="round" fill="none" />
    </G>
  );
}

/** Wooden jetty going into the water (to the right) */
export function Jetty(p: P & { len?: number }) {
  const len = p.len ?? 70;
  return (
    <G {...p}>
      <rect x={0} y={-6} width={len} height={12} rx={2} fill="#E7B07A" stroke={INK} strokeWidth={2.6} />
      {Array.from({ length: Math.floor(len / 10) }, (_, i) => (
        <path key={i} d={`M${6 + i * 10} -6 V6`} stroke={INK} strokeWidth={1.2} />
      ))}
      {[10, len / 2, len - 6].map((x) => (
        <rect key={x} x={x - 2.5} y={5} width={5} height={8} fill="#A0673E" stroke={INK} strokeWidth={1.6} />
      ))}
    </G>
  );
}

export function Boat(p: P & { color?: string; sail?: string }) {
  return (
    <G {...p}>
      <path d="M-22 -6 H22 L14 6 H-14 Z" fill={p.color ?? "#FF6B8B"} stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
      <path d="M0 -6 V-40" stroke={INK} strokeWidth={2.4} />
      <path d="M2 -38 L20 -10 H2 Z" fill={p.sail ?? "#fff"} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
      <path d="M-2 -34 L-16 -10 H-2 Z" fill="#FFC94D" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
      <path d="M-28 10 q 6 -4 12 0 M16 10 q 6 -4 12 0" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" fill="none" />
    </G>
  );
}

export function Seaplane(p: P) {
  return (
    <G {...p}>
      <path d="M-30 4 q 30 6 60 0" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" fill="none" />
      <rect x={-24} y={-4} width={22} height={6} rx={3} fill="#fff" stroke={INK} strokeWidth={2.2} />
      <rect x={4} y={-4} width={22} height={6} rx={3} fill="#fff" stroke={INK} strokeWidth={2.2} />
      <path d="M-10 -4 V-12 M12 -4 V-12" stroke={INK} strokeWidth={2} />
      <path d="M-28 -20 C -28 -30, 22 -30, 30 -20 C 22 -12, -20 -12, -28 -20 Z" fill="#00C2FF" stroke={INK} strokeWidth={2.6} />
      <path d="M8 -24 h10 l4 4 h-14 z" fill="#BFF3FF" stroke={INK} strokeWidth={1.8} />
      <path d="M-34 -28 H24" stroke={INK} strokeWidth={7} strokeLinecap="round" />
      <path d="M-34 -28 H24" stroke="#FFC94D" strokeWidth={3.4} strokeLinecap="round" />
      <path d="M-30 -20 l-8 -10 h6 l8 8" fill="#9945FF" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
      <circle cx={31} cy={-20} r={2.6} fill={INK} />
    </G>
  );
}

export function Surfboard(p: P & { color?: string }) {
  return (
    <G {...p}>
      <ellipse cx={0} cy={-18} rx={6} ry={20} fill={p.color ?? "#C9A6FF"} stroke={INK} strokeWidth={2.4} transform="rotate(14)" />
      <path d="M0 -36 V0" stroke="#14F195" strokeWidth={2.4} transform="rotate(14)" />
    </G>
  );
}

/** Curling surf wave */
export function SurfWave(p: P) {
  return (
    <G {...p}>
      <path d="M-30 0 C -24 -18, -4 -28, 10 -20 C 2 -18, -2 -10, 6 -6 C 14 -2, 22 -6, 30 0 Z" fill="#66D9FF" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
      <path d="M-22 -8 C -16 -18, -4 -22, 6 -18" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" fill="none" />
    </G>
  );
}

export function Cloud(p: P) {
  return (
    <G {...p}>
      <path d="M-30 0 C -40 0, -40 -16, -26 -16 C -24 -30, -4 -32, 0 -20 C 6 -30, 26 -28, 24 -14 C 38 -14, 38 0, 26 0 Z" fill="#fff" stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
    </G>
  );
}

export function Easel(p: P) {
  return (
    <G {...p}>
      <path d="M-12 0 L-4 -40 M12 0 L4 -40 M0 -30 V0" stroke={INK} strokeWidth={3} strokeLinecap="round" />
      <rect x={-18} y={-52} width={36} height={28} rx={2} fill="#fff" stroke={INK} strokeWidth={2.6} />
      <path d="M-14 -30 L-6 -38 L0 -34 L8 -46 L14 -42" stroke="#9945FF" strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M-14 -36 C -6 -44, 4 -40, 14 -48" stroke="#14F195" strokeWidth={2.2} fill="none" strokeLinecap="round" />
    </G>
  );
}

export function PaintPots(p: P) {
  const c = ["#FF6B8B", "#FFC94D", "#14F195", "#00C2FF"];
  return (
    <G {...p}>
      {c.map((col, i) => (
        <g key={i} transform={`translate(${-18 + i * 12} 0)`}>
          <rect x={-5} y={-10} width={10} height={10} rx={2} fill="#fff" stroke={INK} strokeWidth={2} />
          <rect x={-5} y={-10} width={10} height={4} fill={col} stroke={INK} strokeWidth={2} />
        </g>
      ))}
    </G>
  );
}

export function Sparkle(p: P & { color?: string }) {
  return (
    <G {...p}>
      <path d="M0 -10 L2.5 -2.5 L10 0 L2.5 2.5 L0 10 L-2.5 2.5 L-10 0 L-2.5 -2.5 Z" fill={p.color ?? "#FFC94D"} stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
    </G>
  );
}

/** The lab dome inside the crater */
export function LabDome(p: P) {
  return (
    <G {...p}>
      <path d="M0 -58 V-82" stroke={INK} strokeWidth={3} />
      <circle cy={-86} r={6} fill="#14F195" stroke={INK} strokeWidth={2.4} className="blink" />
      <path d="M-46 0 C -46 -70, 46 -70, 46 0 Z" fill="#BFFBE4" stroke={INK} strokeWidth={sw} />
      <path d="M-30 -10 C -32 -40, -10 -52, 6 -52" stroke="#fff" strokeWidth={5} strokeLinecap="round" fill="none" />
      <path d="M-46 0 C -16 -16, 16 -16, 46 0" stroke={INK} strokeWidth={2} fill="none" />
      <path d="M0 -54 V-12 M-34 -30 C -10 -38, 10 -38, 34 -30" stroke={INK} strokeWidth={1.6} fill="none" opacity={0.5} />
      <rect x={-52} y={-4} width={104} height={10} rx={4} fill="#9945FF" stroke={INK} strokeWidth={2.6} />
      <rect x={-8} y={-22} width={16} height={18} rx={4} fill="#9945FF" stroke={INK} strokeWidth={2.2} />
    </G>
  );
}

export function Gem(p: P) {
  return (
    <G {...p}>
      <path d="M-6 -6 L0 -14 L6 -6 L0 4 Z" fill="#14F195" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
    </G>
  );
}
