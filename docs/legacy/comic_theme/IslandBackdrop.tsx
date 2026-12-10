"use client";
// The island behind every /play screen: purple sky, clouds, palm leaves in the top corners,
// rocks and sand at the bottom, and the sea. Drawn in code with the same bold ink outline
// as the characters, so it works today; ChatGPT's painted world scenes can replace it later
// (pass `scene` with an image URL and it is laid over the sky).

const INK = "#1c1030";

function Leaf({ angle, len, w }: { angle: number; len: number; w: number }) {
  return (
    <g transform={`rotate(${angle})`}>
      <path d={`M0,0 Q${len * 0.45},${-w} ${len},0 Q${len * 0.5},${w * 0.7} 0,0 Z`} fill="#3cc45c" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <path d={`M0,0 Q${len * 0.45},${-w * 0.45} ${len},0 Q${len * 0.5},${-w * 0.05} 0,0 Z`} fill="#6fe07f" />
      <path d={`M6,0 Q${len * 0.5},${-w * 0.18} ${len - 8},0`} fill="none" stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
    </g>
  );
}

function Palm({ flip = false }: { flip?: boolean }) {
  return (
    <svg className={`island__palm ${flip ? "is-right" : "is-left"}`} viewBox="-20 -20 240 220" aria-hidden>
      <g transform={flip ? "translate(200,0) scale(-1,1)" : undefined}>
        <Leaf angle={8} len={190} w={42} />
        <Leaf angle={34} len={170} w={38} />
        <Leaf angle={62} len={150} w={34} />
        <Leaf angle={-14} len={150} w={30} />
        <Leaf angle={86} len={120} w={28} />
      </g>
    </svg>
  );
}

function Cloud({ className }: { className: string }) {
  const puffs: [number, number, number][] = [
    [40, 46, 26],
    [72, 32, 32],
    [108, 40, 28],
    [134, 52, 20],
    [20, 56, 16],
  ];
  return (
    <svg className={`island__cloud ${className}`} viewBox="0 0 160 80" aria-hidden>
      {puffs.map(([x, y, r], i) => (
        <circle key={`o${i}`} cx={x} cy={y} r={r} fill="#fff" stroke={INK} strokeWidth={5} />
      ))}
      <rect x={18} y={52} width={120} height={20} rx={10} fill="#fff" stroke={INK} strokeWidth={5} />
      {puffs.map(([x, y, r], i) => (
        <circle key={`i${i}`} cx={x} cy={y} r={r - 2.5} fill="#fff" />
      ))}
      <rect x={20} y={50} width={116} height={19} rx={9} fill="#fff" />
      <path d="M44,40 q10,-14 24,-8" fill="none" stroke="#e6dcff" strokeWidth={5} strokeLinecap="round" />
    </svg>
  );
}

function Rocks({ flip = false }: { flip?: boolean }) {
  return (
    <svg className={`island__rocks ${flip ? "is-right" : "is-left"}`} viewBox="0 0 220 150" aria-hidden>
      <g transform={flip ? "translate(220,0) scale(-1,1)" : undefined}>
        <path d="M-10,150 Q10,108 70,112 Q130,110 170,150 Z" fill="#ffd98a" stroke={INK} strokeWidth={4} />
        <path d="M-10,140 L4,60 L40,30 L78,48 L96,96 L86,140 Z" fill="#8a6a9e" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        <path d="M8,66 L40,38 L64,52 L44,66 L24,96 Z" fill="#a98bbd" />
        <path d="M70,140 L84,92 L118,80 L146,104 L150,140 Z" fill="#7a5a8c" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        <path d="M88,96 L116,86 L130,98 L104,104 Z" fill="#9a7cad" />
      </g>
    </svg>
  );
}

/** A world's own backdrop: a flat wash in its colours, its scene faint behind it. */
export type WorldBackdrop = { scene: string; wash: string };

export function IslandBackdrop({ tone, scene, world }: { tone: "twilight" | "day"; scene?: string; world?: WorldBackdrop }) {
  if (world)
    return (
      <div className="island island--world" style={{ background: world.wash }} aria-hidden>
        <div className="island__scene" style={{ backgroundImage: `url(${world.scene})` }} />
      </div>
    );
  return (
    <div className={`island island--${tone}`} aria-hidden>
      {scene && <div className="island__scene" style={{ backgroundImage: `url(${scene})` }} />}
      <div className="island__sun" />
      <Cloud className="is-a" />
      <Cloud className="is-b" />
      <Cloud className="is-c" />
      <svg className="island__hills" viewBox="0 0 400 60" preserveAspectRatio="none">
        <path d="M0,60 L0,34 Q40,8 90,28 Q130,44 170,20 Q220,-4 270,26 Q320,48 360,22 Q385,10 400,18 L400,60 Z" fill="#c4a7f2" />
      </svg>
      <div className="island__sea" />
      <Rocks />
      <Rocks flip />
      <Palm />
      <Palm flip />
    </div>
  );
}
