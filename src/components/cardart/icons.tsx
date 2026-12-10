// Flat icons for the lesson-card scenes, each drawn in a 48 × 48 box centred on 0,0.
import { Coin, K, SolGlyph, W, star } from "./parts";

const I: Record<string, React.ReactNode> = {
  shell: (
    <g>
      <path d="M-18 10 Q-20 -14 0 -18 Q20 -14 18 10 Z" fill="#ffd0c2" />
      <path d="M0 -16 V10 M-9 -12 L-6 10 M9 -12 L6 10" stroke="#e8957f" strokeWidth="3" strokeLinecap="round" />
      <rect x="-8" y="8" width="16" height="7" rx="3" fill="#e8957f" />
    </g>
  ),
  gold: (
    <g>
      <path d="M-20 12 L-12 -8 H12 L20 12 Z" fill={K.butter} />
      <path d="M-12 -8 H12 L8 0 H-8 Z" fill="#fff3c4" />
      <path d="M-20 12 L-12 -8 H12 L20 12 Z" fill="none" stroke={K.butterD} strokeWidth="2.5" strokeLinejoin="round" />
    </g>
  ),
  note: (
    <g>
      <rect x="-22" y="-13" width="44" height="26" rx="5" fill={K.mintS} stroke={K.mintD} strokeWidth="2.5" />
      <circle cx="0" cy="0" r="7" fill="none" stroke={K.mintD} strokeWidth="2.5" />
      <circle cx="-15" cy="-6" r="2" fill={K.mintD} />
      <circle cx="15" cy="6" r="2" fill={K.mintD} />
    </g>
  ),
  phone: (
    <g>
      <rect x="-13" y="-21" width="26" height="42" rx="7" fill={K.ink} />
      <rect x="-10" y="-16" width="20" height="30" rx="3" fill={K.lilac} />
      <rect x="-6" y="-8" width="12" height="4" rx="2" fill={K.purple} />
      <rect x="-6" y="0" width="8" height="4" rx="2" fill={K.white} />
    </g>
  ),
  bank: (
    <g>
      <path d="M-22 -6 L0 -20 L22 -6 Z" fill={K.ink} />
      <rect x="-20" y="-6" width="40" height="4" fill={K.ink} />
      {[-14, -5, 4, 13].map((x) => (
        <rect key={x} x={x - 2.5} y="-1" width="6" height="15" rx="1.5" fill={K.soft} />
      ))}
      <rect x="-22" y="14" width="44" height="5" rx="2" fill={K.ink} />
    </g>
  ),
  card: (
    <g>
      <rect x="-22" y="-14" width="44" height="28" rx="5" fill={W.main} />
      <rect x="-22" y="-7" width="44" height="6" fill={K.ink} opacity="0.75" />
      <rect x="-16" y="5" width="14" height="4" rx="2" fill={K.white} />
    </g>
  ),
  swap: (
    <g fill="none" stroke={K.ink} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M-16 -6 H14 M8 -12 L14 -6 L8 0" />
      <path d="M16 8 H-14 M-8 2 L-14 8 L-8 14" />
    </g>
  ),
  jar: (
    <g>
      <rect x="-15" y="-12" width="30" height="30" rx="8" fill={K.lilacS} stroke={K.purple} strokeWidth="2.5" />
      <rect x="-12" y="-19" width="24" height="8" rx="3" fill={K.purple} />
      <circle cx="-4" cy="9" r="6" fill={K.butter} stroke={K.butterD} strokeWidth="2" />
      <circle cx="5" cy="3" r="6" fill={K.butter} stroke={K.butterD} strokeWidth="2" />
    </g>
  ),
  ruler: (
    <g>
      <rect x="-22" y="-8" width="44" height="16" rx="4" fill={K.butter} transform="rotate(-20)" />
      <g transform="rotate(-20)" stroke={K.butterD} strokeWidth="2.5" strokeLinecap="round">
        {[-15, -8, -1, 6, 13].map((x, i) => (
          <line key={x} x1={x} y1="-8" x2={x} y2={i % 2 ? -2 : 1} />
        ))}
      </g>
    </g>
  ),
  coin: <Coin x={0} y={-2} r={18} />,
  sol: <Coin x={0} y={-2} r={18} fill={K.purple} edge={K.deep} glyph="sol" ink={K.white} />,
  token: <Coin x={0} y={-2} r={18} fill={K.mint} edge={K.mintD} glyph="T" />,
  dollar: <Coin x={0} y={-2} r={18} fill={K.mintS} edge={K.mintD} glyph="$" />,
  gear: (
    <g>
      <path d={gear(0, 0, 18, 13, 8)} fill={K.soft} />
      <circle cx="0" cy="0" r="6" fill={K.white} />
    </g>
  ),
  game: (
    <g>
      <rect x="-22" y="-11" width="44" height="24" rx="12" fill={W.main} />
      <path d="M-13 1 h10 M-8 -4 v10" stroke={K.white} strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="9" cy="-1" r="3" fill={K.white} />
      <circle cx="15" cy="5" r="3" fill={K.white} />
    </g>
  ),
  image: (
    <g>
      <rect x="-20" y="-16" width="40" height="32" rx="6" fill={K.white} stroke={K.ink} strokeWidth="2.5" />
      <path d="M-15 11 L-5 -1 L3 7 L8 2 L15 11 Z" fill={W.main} />
      <circle cx="9" cy="-7" r="4" fill={K.butter} />
    </g>
  ),
  chart: (
    <g>
      <rect x="-20" y="-16" width="40" height="32" rx="6" fill={K.white} stroke={K.ink} strokeWidth="2.5" />
      <path d="M-14 9 L-5 -1 L2 4 L13 -9" fill="none" stroke={K.purple} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  people: (
    <g>
      <circle cx="-9" cy="-8" r="7" fill="#f2c7a5" />
      <path d="M-21 14 q0 -14 12 -14 q12 0 12 14 z" fill={K.purple} />
      <circle cx="10" cy="-6" r="7" fill="#c98f6b" />
      <path d="M-2 16 q0 -14 12 -14 q12 0 12 14 z" fill={K.mintD} />
    </g>
  ),
  shop: (
    <g>
      <rect x="-19" y="-4" width="38" height="22" rx="3" fill={K.white} stroke={K.ink} strokeWidth="2.5" />
      <path d="M-22 -4 L-18 -16 H18 L22 -4 Z" fill={K.pink} />
      <path d="M-11 -16 L-12 -4 M0 -16 V-4 M11 -16 L12 -4" stroke={K.white} strokeWidth="2.5" />
      <rect x="-5" y="5" width="10" height="13" rx="2" fill={W.main} />
    </g>
  ),
  book: (
    <g>
      <path d="M0 -14 Q-12 -20 -22 -14 V16 Q-12 10 0 16 Z" fill={K.white} stroke={K.ink} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M0 -14 Q12 -20 22 -14 V16 Q12 10 0 16 Z" fill={K.lilacS} stroke={K.ink} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M-17 -6 h11 M-17 1 h11 M-17 8 h8 M6 -6 h11 M6 1 h11" stroke={K.soft} strokeWidth="2" strokeLinecap="round" />
    </g>
  ),
  clock: (
    <g>
      <circle cx="0" cy="0" r="19" fill={K.white} stroke={K.ink} strokeWidth="3" />
      <path d="M0 -11 V0 L8 5" fill="none" stroke={K.purple} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  shield: (
    <g>
      <path d="M0 -20 L17 -13 V0 Q17 14 0 21 Q-17 14 -17 0 V-13 Z" fill={K.mint} />
      <path d="M-7 0 l5 5 l9 -10" fill="none" stroke={K.ink} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  robot: (
    <g>
      <rect x="-17" y="-12" width="34" height="27" rx="8" fill={K.lilac} />
      <line x1="0" y1="-12" x2="0" y2="-19" stroke={K.ink} strokeWidth="2.5" />
      <circle cx="0" cy="-20" r="3" fill={K.pink} />
      <circle cx="-7" cy="0" r="4" fill={K.ink} />
      <circle cx="7" cy="0" r="4" fill={K.ink} />
      <rect x="-7" y="7" width="14" height="3" rx="1.5" fill={K.ink} />
    </g>
  ),
  rocket: (
    <g transform="rotate(35)">
      <path d="M0 -22 Q11 -10 9 10 H-9 Q-11 -10 0 -22 Z" fill={K.white} stroke={K.ink} strokeWidth="2.5" />
      <circle cx="0" cy="-6" r="4" fill={K.sky} />
      <path d="M-9 4 L-16 14 H-9 Z M9 4 L16 14 H9 Z" fill={K.pink} />
      <path d="M-5 11 Q0 24 5 11 Z" fill={K.butter} />
    </g>
  ),
  megaphone: (
    <g>
      <path d="M-16 -5 L10 -16 V16 L-16 5 Z" fill={K.pink} />
      <rect x="-21" y="-6" width="8" height="12" rx="3" fill={K.ink} />
      <path d="M15 -8 q6 8 0 16" fill="none" stroke={K.ink} strokeWidth="3" strokeLinecap="round" />
    </g>
  ),
  lock: (
    <g>
      <path d="M-10 -4 V-10 a10 10 0 0 1 20 0 V-4" fill="none" stroke={K.ink} strokeWidth="4.5" />
      <rect x="-15" y="-5" width="30" height="24" rx="6" fill={K.butter} />
      <circle cx="0" cy="5" r="3.5" fill={K.ink} />
      <rect x="-1.5" y="5" width="3" height="7" fill={K.ink} />
    </g>
  ),
  key: (
    <g transform="rotate(-30)">
      <circle cx="-11" cy="0" r="10" fill={K.butter} stroke={K.butterD} strokeWidth="2.5" />
      <circle cx="-11" cy="0" r="3.5" fill={K.white} />
      <path d="M-1 -3 H20 V3 H16 V9 H11 V3 H-1 Z" fill={K.butter} stroke={K.butterD} strokeWidth="2.5" strokeLinejoin="round" />
    </g>
  ),
  eye: (
    <g>
      <path d="M-22 0 Q0 -20 22 0 Q0 20 -22 0 Z" fill={K.white} stroke={K.ink} strokeWidth="2.5" />
      <circle cx="0" cy="0" r="8" fill={W.main} />
      <circle cx="0" cy="0" r="3.5" fill={K.ink} />
    </g>
  ),
  globe: (
    <g>
      <circle cx="0" cy="0" r="19" fill={K.skyS} stroke={K.sky} strokeWidth="3" />
      <ellipse cx="0" cy="0" rx="8" ry="19" fill="none" stroke={K.sky} strokeWidth="2.5" />
      <path d="M-19 0 H19 M-16 -9 H16 M-16 9 H16" stroke={K.sky} strokeWidth="2.5" />
    </g>
  ),
  cube: (
    <g>
      <path d="M0 -18 L17 -9 V10 L0 19 L-17 10 V-9 Z" fill={W.main} />
      <path d="M0 -18 L17 -9 L0 0 L-17 -9 Z" fill="#fff" opacity="0.45" />
      <path d="M0 0 V19" stroke={K.ink} strokeOpacity="0.2" strokeWidth="2" />
    </g>
  ),
  bolt: <path d="M3 -21 L-13 3 H-1 L-5 21 L13 -4 H1 Z" fill={K.butter} stroke={K.ink} strokeWidth="2.5" strokeLinejoin="round" />,
  ticket: (
    <g>
      <path d="M-22 -12 H22 V-4 a4 4 0 0 0 0 8 V12 H-22 V4 a4 4 0 0 0 0 -8 Z" fill={K.butter} />
      <path d="M-8 -12 V12" stroke={K.butterD} strokeWidth="2.5" strokeDasharray="3 3" />
    </g>
  ),
  pencil: (
    <g transform="rotate(-40)">
      <rect x="-20" y="-5" width="32" height="10" fill={K.butter} />
      <path d="M12 -5 L22 0 L12 5 Z" fill="#f2c7a5" />
      <path d="M19 -1.5 L22 0 L19 1.5 Z" fill={K.ink} />
      <rect x="-24" y="-5" width="5" height="10" rx="2" fill={K.pink} />
    </g>
  ),
  star: <path d={star(0, 0, 20)} fill={K.butter} stroke={K.butterD} strokeWidth="2.5" strokeLinejoin="round" />,
  heart: <path d="M0 16 C-24 0 -14 -20 0 -8 C14 -20 24 0 0 16 Z" fill={K.pink} />,
  warn: (
    <g>
      <path d="M0 -19 L20 16 H-20 Z" fill={K.butter} stroke={K.ink} strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="-2" y="-6" width="4" height="12" rx="2" fill={K.ink} />
      <circle cx="0" cy="11" r="2.4" fill={K.ink} />
    </g>
  ),
  solmark: (
    <g>
      <circle cx="0" cy="0" r="20" fill={K.ink} />
      <SolGlyph x={0} y={0} s={0.9} fill={K.mint} />
    </g>
  ),
};

function gear(cx: number, cy: number, ro: number, ri: number, n: number) {
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a0 = (Math.PI / n) * i;
    const r = i % 2 ? ri : ro;
    pts.push(`${cx + r * Math.cos(a0 - 0.18)},${cy + r * Math.sin(a0 - 0.18)}`, `${cx + r * Math.cos(a0 + 0.18)},${cy + r * Math.sin(a0 + 0.18)}`);
  }
  return `M${pts.join(" L")} Z`;
}

export const ICON_NAMES = Object.keys(I);

/** One icon at x, y, scaled by s. Unknown names draw a star, so nothing is ever blank. */
export function Ico({ name, x, y, s = 1 }: { name: string; x: number; y: number; s?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${s})`}>{I[name] ?? I.star}</g>;
}
