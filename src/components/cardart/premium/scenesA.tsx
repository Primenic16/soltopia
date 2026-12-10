// Premium story scenes, part A (World 1: money, crypto, blockchains, decentralisation, Bitcoin).
// Each scene shows the card's idea; at most one short label. Motion loops 2–4 s (CSS, reduced-motion safe).
import type { CSSProperties, ReactNode } from "react";
import { T, INK, g, useU, Ground, Coin, CoinStack, Slab, Cube, Ledger, Tag, Phone, Laptop, Server, Key, Padlock, Bank, Avatar, Badge, Link2, ChartCard, type Tone } from "./kit";
import { Shell, GoldBar, Banknote, Jar, Magnifier, Crown, Void, Spark, Gear } from "./objects";

export type PProps = { v?: string; a?: string };
export type PScene = (p: PProps) => ReactNode;
const sx = (o: Record<string, string | number>) => o as CSSProperties;

/** A coin that travels from (0,0) by dx/dy on an arc, looping. */
export function Travel({ x, y, dx, dy = 0, arc = -34, children, dur }: { x: number; y: number; dx: number; dy?: number; arc?: number; children: ReactNode; dur?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="ca-tx" style={sx({ "--dx": `${dx}px`, ...(dur ? { animationDuration: `${dur}s` } : {}) })}>
        <g className="ca-ty" style={sx({ "--dy": `${dy}px`, "--arc": `${arc}px`, ...(dur ? { animationDuration: `${dur}s` } : {}) })}>{children}</g>
      </g>
    </g>
  );
}

/** Tiny ledger page shown on a device screen (0,0 = screen top-left). */
function ScreenLedger({ w = 30, rows = 4, hl = 1 }: { w?: number; rows?: number; hl?: number }) {
  return (
    <g>
      <rect x="3" y="3" width={w - 6} height="6" rx="2" fill={T.purple[1]} />
      {Array.from({ length: rows }, (_, i) => (
        <g key={i}>
          <rect x="3" y={12 + i * 8} width={w - 6} height="6" rx="2" fill={i === hl ? T.mint[1] : "#4a4170"} className={i === hl ? "ca-hl" : undefined} />
        </g>
      ))}
    </g>
  );
}

/* 1. Money through the ages: shell, gold, note, phone on rising plinths; each gets a tick. */
export const eras: PScene = () => (
  <>
    {[
      [52, 132, "peach"],
      [120, 122, "butter"],
      [190, 112, "mint"],
      [262, 102, "sky"],
    ].map(([x, y, t], i) => (
      <g key={i}>
        <Ground x={x as number} y={(y as number) + 30} w={70} o={0.16} />
        <Slab x={(x as number) - 30} y={y as number} w={60} h={22} d={9} tone={t as Tone} r={10} />
      </g>
    ))}
    <g className="ca-float">
      <Shell x={52} y={112} s={0.95} />
    </g>
    <g className="ca-float ca-d1">
      <GoldBar x={120} y={104} s={0.95} />
    </g>
    <g className="ca-float ca-d2">
      <Banknote x={190} y={92} s={0.85} rot={-6} />
    </g>
    <g className="ca-float">
      <Phone x={262} y={66} s={0.72}>
        <rect x="3" y="10" width="26" height="12" rx="3" fill={T.mint[1]} />
        <rect x="3" y="26" width="18" height="4" rx="2" fill="#6b5f99" />
        <rect x="3" y="33" width="22" height="4" rx="2" fill="#6b5f99" />
      </Phone>
    </g>
    <path d="M52 80 Q120 40 190 54 T262 26" fill="none" stroke="#fff" strokeWidth="2.5" strokeDasharray="2 6" strokeLinecap="round" opacity="0.9" className="ca-flow" />
    {[
      [74, 92],
      [142, 84],
      [214, 72],
      [286, 40],
    ].map(([x, y], i) => (
      <g key={i} className="ca-tick" style={{ animationDelay: `${i * 0.45}s` }}>
        <Badge x={x} y={y} r={9} />
      </g>
    ))}
    <Tag x={160} y={164} text="whatever people accept" size={10} />
  </>
);

/* 2. Money's three jobs: swap, save, measure, each on its own little stage. */
export const jobs: PScene = () => {
  const u = useU();
  const stage = (x: number, tone: Tone) => (
    <g>
      <Ground x={x} y={150} w={84} o={0.16} />
      <ellipse cx={x} cy={140} rx={42} ry={12} fill={T[tone][2]} />
      <ellipse cx={x} cy={135} rx={42} ry={12} fill={g(u, tone)} />
      <ellipse cx={x - 10} cy={131} rx={20} ry={4} fill="#fff" opacity="0.35" />
    </g>
  );
  return (
    <>
      {stage(62, "sky")}
      {stage(160, "lilac")}
      {stage(258, "mint")}
      {/* swap: coin <-> gift box */}
      <g className="ca-swap-a">
        <Coin x={44} y={104} r={15} tone="butter" />
      </g>
      <g className="ca-swap-b">
        <g transform="translate(82 102)">
          <rect x="-13" y="-10" width="28" height="24" rx="4" fill={T.pink[2]} />
          <rect x="-15" y="-12" width="28" height="24" rx="4" fill={g(u, "pink")} />
          <rect x="-3" y="-12" width="5" height="24" fill={T.butter[1]} />
          <path d="M-1 -12 q-10 -10 -12 -2 q4 4 12 2 q10 -10 12 -2 q-4 4 -12 2" fill={T.butter[1]} />
        </g>
      </g>
      <path d="M50 80 q12 -10 26 0" stroke={T.sky[2]} strokeWidth="3" fill="none" strokeLinecap="round" markerEnd="" />
      <path d="M72 76 l5 4 l-6 2" stroke={T.sky[2]} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {/* save: jar filling */}
      <Jar x={160} y={98} s={0.75} lid="purple" id="jobjar">
        <g className="ca-fill">
          <CoinStack x={0} y={24} n={4} r={15} />
        </g>
      </Jar>
      {/* measure: price tag + ruler */}
      <g transform="translate(258 104)">
        <g transform="rotate(-14)">
          <rect x="-34" y="10" width="64" height="12" rx="3" fill={T.butter[2]} />
          <rect x="-35" y="8" width="64" height="12" rx="3" fill={g(u, "butter")} />
          {Array.from({ length: 11 }, (_, i) => (
            <line key={i} x1={-31 + i * 5.6} y1="8" x2={-31 + i * 5.6} y2={i % 2 ? 12 : 15} stroke={T.butter[2]} strokeWidth="1.4" />
          ))}
        </g>
        <g className="ca-swing" style={{ transformOrigin: "0px -30px" }}>
          <path d="M0 -30 L0 -16" stroke={T.ink[0]} strokeWidth="1.5" />
          <path d="M-14 -16 h22 l8 10 l-8 10 h-22 z" fill={g(u, "purple")} />
          <circle cx="8" cy="-6" r="2.4" fill="#fff" />
          <rect x="-10" y="-9" width="12" height="3" rx="1.5" fill="#fff" opacity="0.85" />
          <rect x="-10" y="-3" width="8" height="3" rx="1.5" fill="#fff" opacity="0.6" />
        </g>
      </g>
    </>
  );
};

/* 3. Today's money: you pay by card, the bank updates its ledger. */
export const bankLedger: PScene = () => {
  const u = useU();
  return (
    <>
      <Ground x={110} y={150} w={140} />
      <Bank x={104} y={104} s={1.05} />
      <Ledger x={196} y={34} w={84} h={96} rows={5} hl={2} tone="sky" tilt={4} />
      <g transform="translate(48 46)" className="ca-float">
        <g transform="rotate(-12)" filter={g(u, "liftsm")}>
          <rect x="-26" y="-16" width="52" height="34" rx="6" fill={g(u, "purple")} />
          <rect x="-20" y="-8" width="12" height="9" rx="2" fill={T.butter[1]} />
          <rect x="-20" y="7" width="30" height="3" rx="1.5" fill="#fff" opacity="0.7" />
          <path d="M-24 -14 h18 l-22 24 z" fill="#fff" opacity="0.25" />
        </g>
      </g>
      <path d="M72 58 Q96 30 104 40" stroke="#fff" strokeWidth="3" strokeDasharray="3 6" fill="none" strokeLinecap="round" className="ca-flow" />
      <path d="M150 60 Q176 44 196 60" stroke="#fff" strokeWidth="3" strokeDasharray="3 6" fill="none" strokeLinecap="round" className="ca-flow" />
    </>
  );
};

/* 4. Person-to-person: a coin travels phone to phone; the bank is optional (v "ask") or crossed (v "direct"). */
export const p2p: PScene = ({ v = "ask" }) => {
  if (v === "direct")
    return (
      <>
        <Ground x={70} y={156} w={90} />
        <Ground x={250} y={156} w={90} />
        <Avatar x={64} y={104} r={34} tone="sky" />
        <Avatar x={256} y={104} r={34} tone="mint" skin="#c98b62" />
        <Phone x={98} y={128} s={0.55} />
        <Phone x={222} y={128} s={0.55} />
        <path d="M104 92 Q160 40 216 92" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="2 7" strokeLinecap="round" opacity="0.9" />
        <Travel x={104} y={88} dx={112} arc={-44}>
          <Coin x={0} y={0} r={15} tone="butter" />
        </Travel>
        <g opacity="0.55">
          <Bank x={160} y={142} s={0.36} />
        </g>
        <Badge x={176} y={128} r={9} ok={false} />
      </>
    );
  return (
    <>
      <Ground x={62} y={160} w={80} />
      <Ground x={258} y={160} w={80} />
      <Phone x={62} y={106} s={1.3}>
        <circle cx="16" cy="22" r="9" fill={T.butter[1]} />
        <rect x="5" y="36" width="22" height="5" rx="2.5" fill={T.mint[1]} />
      </Phone>
      <Phone x={258} y={106} s={1.3}>
        <rect x="5" y="14" width="22" height="16" rx="4" fill="#4a4170" />
        <rect x="5" y="36" width="22" height="5" rx="2.5" fill={T.mint[1]} />
      </Phone>
      <path d="M96 70 Q160 6 224 70" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="2 7" strokeLinecap="round" opacity="0.9" />
      <Travel x={96} y={66} dx={128} arc={-56}>
        <Coin x={0} y={0} r={18} tone="butter" />
      </Travel>
      <g opacity="0.5">
        <Bank x={160} y={130} s={0.66} />
      </g>
      <g className="ca-bob">
        <circle cx="196" cy="94" r="16" fill="#fff" />
        <text x="196" y="101" textAnchor="middle" fontSize="21" fontWeight="900" fill={T.purple[1]}>
          ?
        </text>
      </g>
    </>
  );
};

/* 5. Devices each holding the same ledger page, linked (v "net"), or many copies that agree (v "agree"). */
export const ledgerNet: PScene = ({ v = "net" }) => {
  if (v === "agree")
    return (
      <>
        {[0, 1, 2, 3, 4].map((i) => {
          const x = 34 + i * 54;
          const y = 50 + Math.abs(i - 2) * 10;
          return (
            <g key={i}>
              <Ground x={x + 24} y={y + 92} w={50} o={0.14} />
              <Ledger x={x} y={y} w={48} h={70} rows={4} hl={1} tone={(["sky", "purple", "mint", "peach", "lilac"] as Tone[])[i]} tilt={(i - 2) * 4} />
              <g className="ca-tick" style={{ animationDelay: `${i * 0.3}s` }}>
                <Badge x={x + 40} y={y + 4} r={8} />
              </g>
            </g>
          );
        })}
        <path d="M30 76 H292" stroke={T.mint[1]} strokeWidth="2" strokeDasharray="3 5" opacity="0.8" />
        <Tag x={160} y={160} text="every copy must match" size={10} />
      </>
    );
  const dev: [number, number, "laptop" | "phone" | "server"][] = [
    [56, 66, "laptop"],
    [268, 62, "phone"],
    [46, 140, "phone"],
    [270, 142, "laptop"],
  ];
  return (
    <>
      {dev.map(([x, y], i) => (
        <Link2 key={i} x1={x} y1={y - 14} x2={160} y2={92} flow />
      ))}
      <Link2 x1={56} y1={52} x2={268} y2={48} on={false} />
      <circle cx="160" cy="92" r="56" fill={g(useU(), "glow")} className="ca-pulse" />
      <Ground x={160} y={150} w={80} />
      <Ledger x={126} y={50} w={68} h={86} rows={4} hl={1} tone="purple" />
      {dev.map(([x, y, k], i) =>
        k === "laptop" ? (
          <g key={i}>
            <Ground x={x} y={y + 10} w={70} o={0.16} />
            <Laptop x={x} y={y} s={0.78}>
              <ScreenLedger w={56} rows={3} />
            </Laptop>
          </g>
        ) : (
          <g key={i}>
            <Ground x={x} y={y + 30} w={40} o={0.16} />
            <Phone x={x} y={y} s={0.62}>
              <ScreenLedger w={32} rows={4} />
            </Phone>
          </g>
        ),
      )}
    </>
  );
};

/* 6. Cryptography: a key slides in, the padlock clicks, maths glyphs float around. */
export const lockKey: PScene = () => {
  const u = useU();
  return (
    <>
      <circle cx="170" cy="92" r="64" fill={g(u, "glow")} />
      {[
        ["x²", 60, 40],
        ["π", 250, 36],
        ["7", 280, 110],
        ["∑", 40, 120],
        ["01", 236, 150],
      ].map(([t, x, y], i) => (
        <text key={i} x={x} y={y} fontSize="18" fontWeight="900" fill="#fff" opacity="0.85" className="ca-float" style={{ animationDelay: `${-i * 0.6}s` }}>
          {t}
        </text>
      ))}
      <Ground x={176} y={150} w={90} />
      <Coin x={208} y={70} r={18} tone="butter" />
      <Padlock x={176} y={104} s={1.35} tone="purple" />
      <g className="ca-insert">
        <Key x={70} y={110} s={0.9} tone="butter" rot={0} />
      </g>
    </>
  );
};

/* 7. Thousands of coins: the first one on a plinth, then a cloud of others popping in. */
export const coinCloud: PScene = () => {
  const u = useU();
  const tones: Tone[] = ["purple", "mint", "sky", "peach", "lilac", "pink", "butter", "mint", "sky", "purple", "peach", "lilac"];
  const pts = [
    [146, 50, 15], [184, 34, 12], [222, 46, 18], [262, 30, 11], [290, 60, 14],
    [160, 92, 12], [200, 84, 20], [246, 86, 15], [286, 104, 13], [180, 128, 14], [224, 128, 16], [266, 140, 11],
  ];
  return (
    <>
      <Ground x={74} y={156} w={90} />
      <Slab x={38} y={122} w={72} h={22} d={10} tone="lilac" />
      <g className="ca-float">
        <Coin x={74} y={96} r={28} tone="butter" glyph="1" />
      </g>
      <g transform="translate(74 62)">
        <path d="M-14 0 h28 l-4 8 l4 8 h-28 l4 -8 z" fill={g(u, "pink")} />
        <text y="11" textAnchor="middle" fontSize="8" fontWeight="900" fill="#fff">
          FIRST
        </text>
      </g>
      {pts.map(([x, y, r], i) => (
        <g key={i} className="ca-popin" style={{ animationDelay: `${i * 0.18}s` }}>
          <Coin x={x} y={y} r={r} tone={tones[i]} glyph={i === 6 ? "sol" : "none"} />
        </g>
      ))}
    </>
  );
};

/* 8. Prices move a lot: example schematic line with big up and down arrows taking turns. */
export const swing: PScene = () => {
  const u = useU();
  const pts: [number, number][] = [[40, 118], [70, 70], [100, 104], [130, 52], [160, 120], [190, 80], [220, 132], [248, 64]];
  return (
    <>
      <ChartCard x={24} y={30} w={244} h={124} pts={pts} tone="purple" />
      <g className="ca-updown">
        <path d="M290 76 l-14 0 l14 -22 l14 22 z" fill={g(u, "mint")} />
        <rect x="285" y="74" width="10" height="20" rx="3" fill={T.mint[1]} />
      </g>
      <g className="ca-updown ca-alt">
        <path d="M290 132 l-14 0 l14 22 l14 -22 z" fill={g(u, "pink")} />
        <rect x="285" y="114" width="10" height="20" rx="3" fill={T.pink[1]} />
      </g>
    </>
  );
};

/* 9. Blocks chained together (v "chain"), or one changed block breaking the links after it (v "tamper"). */
export const blocks: PScene = ({ v = "chain" }) => {
  const u = useU();
  const xs = [52, 124, 196, 268];
  const tamper = v === "tamper";
  const link = (x: number, broken: boolean) => (
    <g transform={`translate(${x} 104)`}>
      {broken ? (
        <g>
          <path d="M-12 0 h7 M5 0 h7" stroke={T.grey[2]} strokeWidth="6" strokeLinecap="round" />
          <Spark x={0} y={-6} s={0.9} tone="pink" />
        </g>
      ) : (
        <g>
          <rect x="-14" y="-6" width="16" height="12" rx="6" fill="none" stroke={T.butter[2]} strokeWidth="4" />
          <rect x="-2" y="-6" width="16" height="12" rx="6" fill="none" stroke={T.butter[1]} strokeWidth="4" />
        </g>
      )}
    </g>
  );
  return (
    <>
      {xs.map((x, i) => (
        <Ground key={i} x={x} y={150} w={60} o={0.18} />
      ))}
      {xs.slice(0, 3).map((x, i) => link(x + 36, tamper && i >= 1))}
      {xs.map((x, i) => {
        const bad = tamper && i === 1;
        const after = tamper && i > 1;
        const tone: Tone = bad ? "pink" : after ? "grey" : (["purple", "sky", "mint", "lilac"] as Tone[])[i];
        return (
          <g key={i} className={!tamper && i === 3 ? "ca-drop" : bad ? "ca-shake" : undefined}>
            <Cube x={x} y={54} s={28} tone={tone}>
              <g transform={`translate(${x} ${54 + 16}) scale(1 0.58) rotate(45)`} opacity="0.85">
                <rect x="-11" y="-11" width="22" height="22" rx="3" fill="#fff" opacity="0.6" />
                <rect x="-8" y="-6" width="16" height="3" rx="1.5" fill={T[tone][2]} />
                <rect x="-8" y="0" width="10" height="3" rx="1.5" fill={T[tone][2]} />
              </g>
            </Cube>
            {bad && <path d={`M${x + 2} ${70} l-8 14 l7 10 l-6 14 l5 10`} stroke="#fff" strokeWidth="3" fill="none" strokeLinejoin="round" />}
            {after && <Badge x={x + 18} y={66} r={8} ok={false} />}
          </g>
        );
      })}
      {tamper && <Tag x={124} y={30} text="edited" tone="pink" size={10} />}
      {!tamper && <g className="ca-tick" style={{ animationDelay: "0.9s" }}><Badge x={286} y={56} r={9} /></g>}
    </>
  );
};

/* 10. Anyone can look: a magnifier reads a public ledger of addresses; the people behind them stay unknown. */
export const lookup: PScene = () => {
  const rows = ["7xKq…f3a", "Bz9m…21c", "4hTe…9wd", "Qa1p…k7e"];
  return (
    <>
      <Ground x={112} y={156} w={150} />
      <g filter={g(useU(), "lift")}>
        <rect x="36" y="30" width="150" height="118" rx="14" fill="#fff" />
      </g>
      <rect x="36" y="30" width="150" height="22" rx="11" fill={g(useU(), "sky")} />
      <rect x="36" y="42" width="150" height="10" fill={T.sky[1]} />
      {rows.map((r, i) => (
        <g key={i}>
          <rect x="48" y={62 + i * 20} width="126" height="15" rx="5" fill={i === 1 ? T.mint[0] : T.cream[1]} />
          <text x="56" y={73 + i * 20} fontSize="9.5" fontWeight="800" fill={T.ink[0]} fontFamily="ui-monospace, monospace">
            {r}
          </text>
          <rect x="140" y={66 + i * 20} width="26" height="6" rx="3" fill={T.ink[0]} opacity="0.35" />
        </g>
      ))}
      <g className="ca-scan">
        <Magnifier x={118} y={84} r={22} id="lk">
          <g transform="translate(118 84) scale(1.5) translate(-118 -84)">
            <rect x="48" y="82" width="126" height="15" rx="5" fill={T.mint[0]} />
            <text x="56" y="93" fontSize="9.5" fontWeight="800" fill={T.ink[0]} fontFamily="ui-monospace, monospace">
              {rows[1]}
            </text>
          </g>
        </Magnifier>
      </g>
      {[0, 1].map((i) => (
        <g key={i} className="ca-float" style={{ animationDelay: `${-i}s` }}>
          <Ground x={244 + i * 40} y={150} w={34} o={0.15} />
          <circle cx={244 + i * 40} cy={104 - i * 26} r="18" fill={T.lilac[1]} />
          <circle cx={244 + i * 40} cy={98 - i * 26} r="7" fill={T.lilac[2]} />
          <path d={`M${232 + i * 40} ${116 - i * 26} q12 -14 24 0`} fill={T.lilac[2]} />
          <text x={244 + i * 40} y={104 - i * 26} textAnchor="middle" fontSize="16" fontWeight="900" fill="#fff">
            ?
          </text>
        </g>
      ))}
    </>
  );
};

/* 11. Many nodes, no boss (v "noboss"), or one node down while the rest carry on (v "down"). */
export const nodes: PScene = ({ v = "noboss" }) => {
  const down = v === "down";
  const ring = Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI * 2 * i) / 6 - Math.PI / 2;
    return [160 + Math.cos(a) * 112, 92 + Math.sin(a) * 58] as [number, number];
  });
  return (
    <>
      {ring.map(([x, y], i) => {
        const [nx, ny] = ring[(i + 1) % 6];
        const off = down && (i === 1 || i === 0);
        return <Link2 key={`l${i}`} x1={x} y1={y} x2={nx} y2={ny} on={!off} flow={!off} />;
      })}
      {ring.map(([x, y], i) => (i % 2 ? <Link2 key={`c${i}`} x1={x} y1={y} x2={ring[(i + 3) % 6][0]} y2={ring[(i + 3) % 6][1]} on={!(down && (i === 1 || i === 3 && false))} flow={!down || i !== 1} /> : null))}
      {down ? (
        <circle cx="160" cy="92" r="40" fill={g(useU(), "mintglow")} className="ca-pulse" />
      ) : (
        <g>
          <g opacity="0.45">
            <Crown x={160} y={88} s={1.4} />
          </g>
          <Badge x={186} y={104} r={12} ok={false} />
        </g>
      )}
      {ring.map(([x, y], i) => {
        const dead = down && i === 1;
        const kind = i % 3;
        return (
          <g key={i} opacity={dead ? 0.55 : 1} className={dead ? "ca-shake" : undefined}>
            <Ground x={x} y={y + 24} w={34} o={0.15} />
            {kind === 0 ? <Server x={x} y={y + 8} s={0.7} on={!dead} /> : kind === 1 ? <Laptop x={x} y={y + 16} s={0.75} /> : <Phone x={x} y={y + 2} s={0.62} />}
            {dead && (
              <g>
                <circle cx={x + 6} cy={y - 22} r="6" fill={T.grey[1]} className="ca-smoke" />
                <circle cx={x + 12} cy={y - 30} r="4" fill={T.grey[1]} className="ca-smoke" style={{ animationDelay: "0.6s" }} />
                <Badge x={x + 16} y={y - 4} r={8} ok={false} />
              </g>
            )}
          </g>
        );
      })}
      {down && <Tag x={160} y={94} text="still running" tone="mint" size={10} />}
    </>
  );
};

/* 12. Validators: three servers each check the new block; ticks pop, the block glows when all agree. */
export const validators: PScene = () => {
  const u = useU();
  return (
    <>
      <circle cx="160" cy="58" r="46" fill={g(u, "mintglow")} className="ca-agree" />
      <g className="ca-float">
        <Cube x={160} y={22} s={26} tone="purple">
          <g transform="translate(160 37) scale(1 0.58) rotate(45)">
            <rect x="-10" y="-10" width="20" height="20" rx="3" fill="#fff" opacity="0.5" />
          </g>
        </Cube>
      </g>
      {[70, 160, 250].map((x, i) => (
        <g key={i}>
          <Ground x={x} y={160} w={50} />
          <Server x={x} y={128} s={0.78} />
          <path d={`M${x} ${92} L${160 + (x - 160) * 0.3} 92`} stroke="#fff" strokeWidth="3" strokeDasharray="2 6" strokeLinecap="round" className="ca-flow" />
          <g className="ca-tick" style={{ animationDelay: `${0.3 + i * 0.45}s` }}>
            <Badge x={x + 20} y={92} r={10} />
          </g>
        </g>
      ))}
    </>
  );
};

/* 13. No undo: the coin falls into a void; the help desk is closed. */
export const wrongSend: PScene = () => {
  const u = useU();
  return (
    <>
      <Ground x={64} y={160} w={80} />
      <Phone x={64} y={104} s={1.3}>
        <rect x="5" y="10" width="22" height="7" rx="3" fill="#6b5f99" />
        <rect x="5" y="22" width="22" height="9" rx="3" fill={T.pink[1]} />
        <rect x="5" y="36" width="14" height="5" rx="2.5" fill="#6b5f99" />
      </Phone>
      <Void x={222} y={138} r={56} />
      <Travel x={100} y={62} dx={122} dy={72} arc={-30}>
        <g className="ca-shrink">
          <Coin x={0} y={0} r={18} tone="butter" />
        </g>
      </Travel>
      <g transform="translate(268 48) scale(1.3)">
        <Ground x={0} y={22} w={44} o={0.15} />
        <path d="M-20 14 a20 20 0 0 1 40 0 z" fill={g(u, "butter")} />
        <rect x="-24" y="12" width="48" height="7" rx="3" fill={T.ink[1]} />
        <circle cx="0" cy="-8" r="3.5" fill={T.butter[2]} />
        <path d="M-13 4 a14 14 0 0 1 8 -10" stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.8" />
        <Badge x={18} y={-6} r={9} ok={false} />
      </g>
    </>
  );
};

/* 14. Only 21 million: a jar fills ever more slowly towards a hard line. */
export const capJar: PScene = () => {
  return (
    <>
      <Ground x={160} y={158} w={110} />
      <Jar x={150} y={108} s={1.45} lid="purple" id="cap">
        <rect x="-30" y="-6" width="60" height="44" fill={T.butter[0]} opacity="0.6" />
        {[0, 1, 2].map((r) =>
          [-14, 0, 14].map((cx, i) => <Coin key={`${r}${i}`} x={cx + (r % 2) * 6} y={28 - r * 11} r={10} tone="butter" glyph="none" edge={0.25} />),
        )}
      </Jar>
      <line x1="96" y1="84" x2="206" y2="84" stroke={T.pink[2]} strokeWidth="3" strokeDasharray="6 5" />
      <Tag x={252} y={84} text="21M max" tone="pink" size={12} />
      <g className="ca-drip">
        <Coin x={150} y={26} r={9} tone="butter" glyph="none" />
      </g>
    </>
  );
};

/* 15. Mining: three rigs race for the next block; the winner's coin pops out. */
export const mining: PScene = () => {
  const u = useU();
  return (
    <>
      <circle cx="160" cy="44" r="36" fill={g(u, "glow")} className="ca-pulse" />
      <g className="ca-float">
        <Cube x={160} y={14} s={22} tone="butter" />
      </g>
      {[66, 160, 254].map((x, i) => (
        <g key={i}>
          <Ground x={x} y={162} w={52} />
          <Server x={x} y={128} s={1} />
          <Gear x={x + 22} y={92} r={10} tone={(["sky", "mint", "lilac"] as Tone[])[i]} spin rev={i % 2 === 1} />
          {[0, 1, 2].map((k) => (
            <path key={k} d={`M${x - 10 + k * 8} 86 q3 -6 0 -12`} stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" className="ca-heat" style={{ animationDelay: `${(k + i) * 0.3}s` }} />
          ))}
        </g>
      ))}
      <g className="ca-win">
        <Coin x={160} y={78} r={14} tone="butter" />
      </g>
    </>
  );
};

/* 16. Small pieces: one coin splits into ever-smaller slices; a magnifier finds the tiniest. */
export const slices: PScene = () => {
  const sizes = [14, 10, 7, 5, 3.5, 2.5];
  return (
    <>
      <Ground x={70} y={150} w={90} />
      <Coin x={70} y={102} r={40} tone="butter" />
      {sizes.map((r, i) => (
        <g key={i} className="ca-popin" style={{ animationDelay: `${i * 0.2}s` }}>
          <Coin x={134 + i * 24 + (i > 3 ? -10 * (i - 3) : 0)} y={96 + (i % 2) * 14 - i * 2} r={r} tone="butter" glyph={r > 6 ? "star" : "none"} />
        </g>
      ))}
      <Magnifier x={262} y={76} r={26} id="sl">
        <g transform="translate(262 76)">
          <Coin x={0} y={0} r={14} tone="butter" />
        </g>
      </Magnifier>
      <Tag x={160} y={160} text="100 million slices" size={10} />
    </>
  );
};
