// Stand-in villains (owner 2026-12-13: the plain hoods looked "too noob"). Each villain gets a shadow figure with
// its own colours, a masked face with glowing eyes, and one prop that tells its trick at a glance. Drawn in code
// until the real poses pass image QC (content/villains.ts, VILLAIN_ART_READY); not final art.
import type { VillainId } from "@/content/villains";

type Look = { body: string; trim: string; eye: string };
const LOOK: Record<VillainId, Look> = {
  nocoin: { body: "#4a1d5e", trim: "#ffcf4a", eye: "#ff7ad9" },
  "vault-ghost": { body: "#c9d6ee", trim: "#7fb8ff", eye: "#38e1ff" },
  "rug-rascal": { body: "#2f4a3a", trim: "#ff9a3c", eye: "#ffe14a" },
  "stable-wizard": { body: "#1d4a5a", trim: "#7ff0d8", eye: "#7ff0d8" },
  "yield-baron": { body: "#5a1a2a", trim: "#e8c27a", eye: "#ffb347" },
  "exchange-king": { body: "#262a6b", trim: "#ffd34a", eye: "#ff5a6e" },
  syndicate: { body: "#16121f", trim: "#ff3b5c", eye: "#ff3b5c" },
  mastermind: { body: "#120c22", trim: "#b14bff", eye: "#ff2d55" },
};

/** Shoulders and torso, shared by most figures. */
const TORSO = "M50 66 C34 66 22 72 16 84 C12 94 10 108 10 120 L10 150 L90 150 L90 120 C90 108 88 94 84 84 C78 72 66 66 50 66 Z";

/** A dark mask band across the eyes, with two glowing eyes. */
function Mask({ y = 48, eye, band = "#0c0814", w = 30 }: { y?: number; eye: string; band?: string; w?: number }) {
  return (
    <g>
      <path d={`M${50 - w / 2} ${y - 4} Q50 ${y - 8} ${50 + w / 2} ${y - 4} L${50 + w / 2 - 2} ${y + 5} Q50 ${y + 2} ${50 - w / 2 + 2} ${y + 5} Z`} fill={band} />
      <path d={`M${41} ${y - 1} L${47} ${y + 1} L${41} ${y + 2.5} Z`} fill={eye} className="vshadow__eye" />
      <path d={`M${59} ${y - 1} L${53} ${y + 1} L${59} ${y + 2.5} Z`} fill={eye} className="vshadow__eye" />
    </g>
  );
}

function Head({ fill, y = 46, r = 17 }: { fill: string; y?: number; r?: number }) {
  return <ellipse cx="50" cy={y} rx={r} ry={r + 2} fill={fill} />;
}

/** One villain, standing, from the waist up. */
function Figure({ id }: { id: VillainId }) {
  const l = LOOK[id];
  switch (id) {
    case "nocoin":
      return (
        <g>
          <path d={TORSO} fill={l.body} />
          <path d="M50 66 L40 150 L60 150 Z" fill="#2e0f3c" />
          <Head fill={l.body} />
          <Mask eye={l.eye} />
          {/* Crown */}
          <path d="M34 30 L38 16 L44 26 L50 12 L56 26 L62 16 L66 30 Z" fill={l.trim} />
          {/* The fake coin: no chain behind it */}
          <circle cx="50" cy="104" r="13" fill={l.trim} />
          <circle cx="50" cy="104" r="9.5" fill="none" stroke="#b8860b" strokeWidth="1.5" />
          <text x="50" y="109.5" textAnchor="middle" fontSize="15" fontWeight="900" fill="#7a4f00">?</text>
        </g>
      );
    case "vault-ghost":
      return (
        <g opacity="0.92">
          <path d="M50 22 C30 22 20 40 20 60 L18 146 L30 136 L40 148 L50 136 L60 148 L70 136 L82 146 L80 60 C80 40 70 22 50 22 Z" fill={l.body} />
          <ellipse cx="42" cy="50" rx="5" ry="7" fill="#1a2440" />
          <ellipse cx="58" cy="50" rx="5" ry="7" fill="#1a2440" />
          <circle cx="42" cy="51" r="2" fill={l.eye} className="vshadow__eye" />
          <circle cx="58" cy="51" r="2" fill={l.eye} className="vshadow__eye" />
          {/* Keyhole: the emptied vault */}
          <circle cx="50" cy="92" r="7" fill={l.trim} />
          <path d="M46 96 L54 96 L56 112 L44 112 Z" fill={l.trim} />
        </g>
      );
    case "rug-rascal":
      return (
        <g>
          <path d={TORSO} fill={l.body} />
          <Head fill="#e0a77a" />
          {/* Beanie */}
          <path d="M32 42 C32 24 68 24 68 42 Z" fill={l.trim} />
          <rect x="31" y="38" width="38" height="6" rx="3" fill="#c46a1c" />
          <Mask y={50} eye={l.eye} />
          {/* Bandana over the mouth */}
          <path d="M33 54 L67 54 L58 70 L50 74 L42 70 Z" fill="#c43c3c" />
          {/* The rug, rolled up under one arm */}
          <g transform="rotate(-22 74 110)">
            <rect x="52" y="102" width="46" height="16" rx="8" fill="#d9483b" />
            <rect x="60" y="102" width="5" height="16" fill="#ffd34a" />
            <rect x="72" y="102" width="5" height="16" fill="#3fb6a8" />
            <rect x="84" y="102" width="5" height="16" fill="#ffd34a" />
            <ellipse cx="97" cy="110" rx="4" ry="8" fill="#a8322a" />
          </g>
        </g>
      );
    case "stable-wizard":
      return (
        <g>
          <path d="M50 66 C30 66 16 80 12 104 L8 150 L92 150 L88 104 C84 80 70 66 50 66 Z" fill={l.body} />
          <Head fill="#d9b48f" />
          <Mask eye={l.eye} />
          {/* Beard */}
          <path d="M36 54 C38 74 46 84 50 88 C54 84 62 74 64 54 Z" fill="#eef2f5" />
          {/* Hat with a $1 star */}
          <path d="M28 34 L72 34 L54 2 Z" fill={l.body} />
          <rect x="24" y="31" width="52" height="6" rx="3" fill="#123844" />
          <path d="M50 12 L52.4 18 L58.6 18 L53.6 21.8 L55.6 28 L50 24.2 L44.4 28 L46.4 21.8 L41.4 18 L47.6 18 Z" fill={l.trim} />
          {/* The "always $1" orb */}
          <circle cx="50" cy="112" r="11" fill={l.trim} opacity="0.9" />
          <text x="50" y="116.5" textAnchor="middle" fontSize="11" fontWeight="900" fill="#0d3a33">$1</text>
        </g>
      );
    case "yield-baron":
      return (
        <g>
          <path d={TORSO} fill={l.body} />
          <path d="M42 66 L50 98 L58 66 Z" fill="#f4ece0" />
          <path d="M44 70 L50 74 L56 70 L56 78 L50 74 L44 78 Z" fill={l.trim} />
          <Head fill="#e6b896" />
          <Mask eye={l.eye} />
          {/* Monocle on the right eye */}
          <circle cx="57" cy="49" r="5.5" fill="none" stroke={l.trim} strokeWidth="1.6" />
          <path d="M62 51 Q66 60 62 70" fill="none" stroke={l.trim} strokeWidth="1" />
          {/* Moustache */}
          <path d="M38 60 Q44 55 50 59 Q56 55 62 60 Q56 63 50 61 Q44 63 38 60 Z" fill="#2a1410" />
          {/* Top hat */}
          <rect x="34" y="8" width="32" height="24" rx="2" fill="#1a0a10" />
          <rect x="28" y="29" width="44" height="5" rx="2.5" fill="#1a0a10" />
          <rect x="34" y="24" width="32" height="4" fill={l.trim} />
          {/* A padlock: withdrawals frozen */}
          <rect x="66" y="112" width="16" height="13" rx="2" fill={l.trim} />
          <path d="M69 112 L69 107 C69 101 79 101 79 107 L79 112" fill="none" stroke={l.trim} strokeWidth="2.5" />
        </g>
      );
    case "exchange-king":
      return (
        <g>
          {/* Cape with a high collar */}
          <path d="M50 60 C26 60 10 80 6 150 L94 150 C90 80 74 60 50 60 Z" fill="#a3253a" />
          <path d={TORSO} fill={l.body} />
          <path d="M30 64 L36 80 L50 70 L64 80 L70 64 Z" fill={l.trim} />
          <Head fill="#efc4a0" />
          <Mask eye={l.eye} />
          {/* Crown with a gem */}
          <path d="M32 32 L34 14 L42 24 L50 10 L58 24 L66 14 L68 32 Z" fill={l.trim} />
          <circle cx="50" cy="24" r="3" fill="#ff5a6e" />
          {/* An empty vault behind the shine: a falling chart */}
          <path d="M34 100 L44 108 L52 102 L66 122" fill="none" stroke={l.trim} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M60 122 L67 123 L66 116" fill="none" stroke={l.trim} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );
    case "syndicate":
      return (
        <g>
          {[-26, 26].map((dx) => (
            <g key={dx} transform={`translate(${dx} 10) scale(0.82)`} style={{ transformOrigin: "50px 150px" }} opacity="0.85">
              <path d={TORSO} fill="#241c33" />
              <Head fill="#241c33" />
              <Mask eye={l.eye} band="#05030a" />
            </g>
          ))}
          <path d={TORSO} fill={l.body} />
          <path d="M50 66 L46 76 L50 110 L54 76 Z" fill={l.trim} />
          <Head fill={l.body} />
          {/* Mirrored visor: the fake screen */}
          <rect x="32" y="40" width="36" height="14" rx="7" fill="#05030a" />
          <rect x="34" y="42" width="32" height="10" rx="5" fill={l.eye} opacity="0.85" className="vshadow__eye" />
          <rect x="36" y="44" width="10" height="2" rx="1" fill="#fff" opacity="0.7" />
        </g>
      );
    case "mastermind":
      // The big boss: much bulkier than the others (STORY.md), filling the frame, a high collar and one glowing visor.
      return (
        <g>
          <path d="M50 52 C24 52 4 64 2 90 L0 150 L100 150 L98 90 C96 64 76 52 50 52 Z" fill={l.body} />
          <path d="M22 58 L30 40 L40 56 Z M78 58 L70 40 L60 56 Z" fill={l.trim} />
          <path d="M50 58 L44 64 L50 120 L56 64 Z" fill={l.trim} opacity="0.9" />
          <path d="M10 100 L30 100 M70 100 L90 100" stroke={l.trim} strokeWidth="2" opacity="0.6" />
          <ellipse cx="50" cy="36" rx="15" ry="18" fill="#1d1533" />
          <rect x="35" y="30" width="30" height="9" rx="4.5" fill="#05030a" />
          <rect x="37" y="32" width="26" height="5" rx="2.5" fill={l.eye} className="vshadow__eye" />
          {/* A circlet of wires: every raid ran through him */}
          <path d="M36 22 L40 14 L45 20 L50 10 L55 20 L60 14 L64 22" fill="none" stroke={l.trim} strokeWidth="2.5" strokeLinejoin="round" />
        </g>
      );
  }
}

/** A villain stand-in. With no id (the intro's raiders) it draws a nameless masked raider. */
export function VillainShadow({ id, className, label }: { id?: VillainId; className?: string; label: string }) {
  return (
    <svg className={`vshadow${className ? ` ${className}` : ""}`} viewBox="0 0 100 150" role="img" aria-label={label || undefined} aria-hidden={label ? undefined : true} style={{ aspectRatio: "2 / 3" }}>
      {id ? (
        <Figure id={id} />
      ) : (
        <g>
          <path d={TORSO} fill="#1d1530" />
          <Head fill="#1d1530" />
          <Mask eye="#ff3b5c" />
        </g>
      )}
    </svg>
  );
}
