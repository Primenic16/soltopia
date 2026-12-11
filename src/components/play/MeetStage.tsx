// "Meet <mentor>" picture: Sollie stands on a prop from the mentor's world, so his head comes up
// near the mentor's (owner, 2026-12-11: "make him stand on a table or something"). The mentor art
// is cut at the waist, so the mentor stands behind the prop and its front hides the cut.
// Scale rule (src/content/scale.ts): Sollie is half a human; a waist-up pose is half a human too,
// so Sollie's picture is as tall as the mentor's. Props are flat 2D, drawn in code, no outlines.
import type { CSSProperties, ReactNode } from "react";
import { ArtSlot } from "@/components/ui";
import { sollieScale } from "@/content/scale";
import type { Mentor } from "@/content/mentors";

// Prop box is 646 × 100 (the panel is 1.55 wide per unit of height; the prop is 24% of the height).
// Top surface: y 0–16 (Sollie's feet sit on it). Front: y 16–100.
const W = 646;
const shade = (c: string, a: number) => `color-mix(in srgb, ${c} ${100 - a}%, #2b1a3d)`;

function Slab({ top, front, x = 0, w = W, y = 0 }: { top: string; front: string; x?: number; w?: number; y?: number }) {
  return (
    <>
      <rect x={x} y={y} width={w} height={16} rx={6} fill={top} />
      <rect x={x} y={y + 12} width={w} height={100 - y - 12} fill={front} />
      <rect x={x} y={y + 12} width={w} height={6} fill={shade(front, 18)} opacity={0.6} />
    </>
  );
}

const PROPS: Record<string, ReactNode> = {
  // Ellie: her studio table, paint pots and a splash
  "crypto-basics": (
    <>
      <Slab top="#ffd3e6" front="#ff8fbf" />
      <circle cx={430} cy={6} r={9} fill="#9945ff" />
      <circle cx={455} cy={8} r={7} fill="#19b3f0" />
      <circle cx={476} cy={9} r={6} fill="#f0b400" />
      <path d="M520 40 q30 -10 60 8 q-20 22 -60 -8z" fill="#ffffff" opacity={0.55} />
    </>
  ),
  // Bernie: the lifeguard tower step, red and white planks
  "wallets-safety": (
    <>
      <Slab top="#fff6f0" front="#ff5a4f" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x={20 + i * 108} y={34} width={54} height={66} fill="#ffffff" opacity={0.9} />
      ))}
    </>
  ),
  // Ali: fish crates at the stall
  "market-fundamentals": (
    <>
      <Slab top="#f6d9a8" front="#d99a52" />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={10 + i * 215} y={22} width={196} height={78} rx={6} fill="#c98a45" />
          <rect x={22 + i * 215} y={40} width={172} height={10} rx={5} fill="#e7b675" />
          <rect x={22 + i * 215} y={66} width={172} height={10} rx={5} fill="#e7b675" />
        </g>
      ))}
      <path d="M140 2 q22 -14 44 0 l14 -8 v16 l-14 -8 q-22 14 -44 0z" fill="#7ac8f0" />
    </>
  ),
  // Kim: planks on wooden crates at the building site, an upturned bucket
  "reading-charts": (
    <>
      <Slab top="#f4c98c" front="#c9874a" />
      {[0, 1, 2].map((i) => (
        <rect key={i} x={0} y={30 + i * 24} width={W} height={5} fill="#a86b35" opacity={0.55} />
      ))}
      <path d="M430 0 h52 l-8 -22 h-36z" fill="#ffc83d" transform="translate(0 0)" />
      <rect x={426} y={-2} width={60} height={6} rx={3} fill="#e0a800" />
    </>
  ),
  // Paul: the stone table in his chess garden, a chessboard edge
  "risk-strategy": (
    <>
      <Slab top="#e9e4f4" front="#b7aed0" />
      {Array.from({ length: 16 }, (_, i) => (
        <rect key={i} x={i * 40.4} y={22} width={20.2} height={12} fill="#5b4b82" opacity={0.55} />
      ))}
    </>
  ),
  // Ravi: a street bench on the neon street
  "solana-onchain": (
    <>
      <Slab top="#3a2d5c" front="#241a3d" />
      <rect x={0} y={12} width={W} height={5} fill="#14f195" />
      <rect x={40} y={60} width={W - 80} height={5} rx={2} fill="#9945ff" opacity={0.85} />
    </>
  ),
};

export function MeetStage({ mentor, world }: { mentor: Mentor; world: string }) {
  return (
    <div className="card__art card__meet" aria-hidden style={{ "--sollie-k": sollieScale("hello") } as CSSProperties}>
      <ArtSlot id={mentor.moods.hello} className="card__meet-mentor" decorative />
      <svg className="card__meet-prop" viewBox={`0 -24 ${W} 124`} preserveAspectRatio="xMidYMax meet">
        {PROPS[world] ?? <Slab top="#f2ecff" front="#cdbdf5" />}
      </svg>
      <ArtSlot id="sollie.idle" className="card__meet-sollie" decorative />
    </div>
  );
}

// Opening cards of World 1 on the beach (cb.intro: Sollie alone; cb.arnold: Arnold hops onto a rock).
export const BEACH_KEYS = new Set(["cb.intro", "cb.arnold"]);
export function BeachStage({ art }: { art: string }) {
  const arnold = art === "cb.arnold";
  return (
    <div className={`card__art card__meet card__beach${arnold ? " card__beach--two" : ""}`} aria-hidden>
      <svg className="card__meet-prop" viewBox={`0 -24 ${W} 124`} preserveAspectRatio="xMidYMax meet">
        <path d={`M0 6 q160 -14 323 0 t323 0 V100 H0z`} fill="#ffe2a8" />
        <path d={`M0 30 q160 -10 323 0 t323 0`} stroke="#ffd27a" strokeWidth={6} fill="none" />
        {arnold && <path d="M420 8 q20 -34 80 -30 q58 4 70 30z" fill="#b9a7d9" />}
      </svg>
      <ArtSlot id="sollie.idle" className="card__meet-sollie" decorative />
      {arnold && <ArtSlot id="arnold.idle" className="card__beach-arnold" decorative />}
    </div>
  );
}
