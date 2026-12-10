// Fluent 3D variant of the World 1 card pictures (owner, 2026-12-10: "test fluent 3d on world 1").
// Props are Microsoft Fluent Emoji 3D objects (MIT, "Fluent Emoji by Microsoft", public/art/fluent3d/LICENSE);
// code does the layout, the world-tinted backdrop, the shadows, the one label and the teaching motion.
// Scene names match PREMIUM so PREMIUM_ART maps both styles. No face or people emoji as characters.
// Crypto coins are our own drawn coins: the Fluent coin carries a bank mark, so it is used only for ordinary money.
"use client";
import { useId, type CSSProperties } from "react";
import { Canvas, Ground, Tag, Link2, Badge, Coin, T, g, useU, type Tone } from "../premium/kit";
import { Travel, type PProps, type PScene } from "../premium/scenesA";
import { Balance } from "../premium/objects";
import type { PremiumName } from "../premium";

/** One Fluent 3D object, centred on (x, y), `s` px wide; optional soft shadow under it. */
function E({ n, x, y, s = 60, shadow = true, rot = 0, flip = false, className, style, o }: { n: string; x: number; y: number; s?: number; shadow?: boolean; rot?: number; flip?: boolean; className?: string; style?: CSSProperties; o?: number }) {
  return (
    <g>
      {shadow && <Ground x={x} y={y + s * 0.46} w={s * 0.9} o={0.2} />}
      <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${flip ? -1 : 1} 1)`}>
        <g className={className} style={style}>
          <image href={`/art/fluent3d/${n}.webp`} x={-s / 2} y={-s / 2} width={s} height={s} opacity={o} />
        </g>
      </g>
    </g>
  );
}
/** A soft round plinth for an object to stand on. */
function Disc({ x, y, w = 70, tone = "lilac" as Tone }: { x: number; y: number; w?: number; tone?: Tone }) {
  const u = useU();
  return (
    <g>
      <Ground x={x} y={y + 10} w={w * 1.1} o={0.16} />
      <ellipse cx={x} cy={y + 5} rx={w / 2} ry={w / 7} fill={T[tone][2]} />
      <ellipse cx={x} cy={y} rx={w / 2} ry={w / 7} fill={g(u, tone)} />
    </g>
  );
}
const dots = (d: string) => <path d={d} fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="2 7" strokeLinecap="round" opacity="0.9" className="ca-flow" />;

const F: Record<PremiumName, PScene> = {
  eras: () => (
    <>
      {[[50, 136, "peach"], [122, 126, "butter"], [196, 116, "mint"], [268, 106, "sky"]].map(([x, y, t], i) => <Disc key={i} x={x as number} y={y as number} w={64} tone={t as Tone} />)}
      <E n="spiral-shell" x={50} y={112} s={52} shadow={false} className="ca-float" />
      <E n="coin" x={122} y={100} s={52} shadow={false} className="ca-float ca-d1" />
      <E n="dollar-banknote" x={196} y={90} s={56} shadow={false} className="ca-float ca-d2" />
      <E n="mobile-phone" x={268} y={76} s={56} shadow={false} className="ca-float" />
      {dots("M50 74 Q122 40 196 54 T268 34")}
      {[[70, 86], [142, 76], [216, 64], [290, 46]].map(([x, y], i) => (
        <g key={i} className="ca-tick" style={{ animationDelay: `${i * 0.45}s` }}>
          <Badge x={x} y={y} r={9} />
        </g>
      ))}
      <Tag x={160} y={164} text="whatever people accept" size={10} />
    </>
  ),
  jobs: () => (
    <>
      <Disc x={62} y={138} w={84} tone="sky" />
      <Disc x={160} y={138} w={84} tone="lilac" />
      <Disc x={258} y={138} w={84} tone="mint" />
      <g className="ca-swap-a"><E n="coin" x={44} y={112} s={38} shadow={false} /></g>
      <g className="ca-swap-b"><E n="wrapped-gift" x={84} y={108} s={44} shadow={false} /></g>
      <E n="jar" x={160} y={100} s={72} shadow={false} />
      <g className="ca-fill"><E n="coin" x={160} y={112} s={30} shadow={false} /></g>
      <E n="straight-ruler" x={250} y={114} s={56} shadow={false} />
      <g className="ca-swing" style={{ transformOrigin: "270px 72px" }}><E n="label" x={276} y={88} s={40} shadow={false} /></g>
    </>
  ),
  bankLedger: () => (
    <>
      <E n="classical-building" x={110} y={92} s={110} />
      <E n="credit-card" x={40} y={46} s={52} shadow={false} rot={-12} className="ca-float" />
      <E n="ledger" x={242} y={84} s={96} />
      <g className="ca-hl"><rect x="214" y="80" width="48" height="8" rx="4" fill={T.mint[1]} opacity="0.9" /></g>
      {dots("M64 56 Q90 30 104 44")}
      {dots("M162 70 Q186 50 204 64")}
    </>
  ),
  p2p: ({ v = "ask" }) => (
    <>
      <E n="mobile-phone" x={62} y={100} s={88} />
      <E n="mobile-phone" x={258} y={100} s={88} flip />
      {dots("M96 64 Q160 6 224 64")}
      <Travel x={96} y={60} dx={128} arc={-56}>
        <Coin x={0} y={0} r={17} tone="purple" glyph="sol" />
      </Travel>
      <E n="classical-building" x={160} y={122} s={58} o={0.45} shadow={false} />
      {v === "direct" ? <Badge x={182} y={106} r={11} ok={false} /> : <E n="red-question-mark" x={196} y={88} s={34} shadow={false} className="ca-bob" />}
    </>
  ),
  ledgerNet: ({ v = "net" }) =>
    v === "agree" ? (
      <>
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <E n="page-facing-up" x={46 + i * 57} y={86 + Math.abs(i - 2) * 8} s={64} rot={(i - 2) * 5} />
            <g className="ca-tick" style={{ animationDelay: `${i * 0.3}s` }}><Badge x={64 + i * 57} y={62 + Math.abs(i - 2) * 8} r={9} /></g>
          </g>
        ))}
        <path d="M24 88 H296" stroke={T.mint[1]} strokeWidth="2.5" strokeDasharray="3 5" opacity="0.9" />
        <Tag x={160} y={160} text="every copy must match" size={10} />
      </>
    ) : (
      <>
        {[[52, 48], [270, 46], [48, 136], [272, 136]].map(([x, y], i) => <Link2 key={i} x1={x} y1={y} x2={160} y2={92} flow />)}
        <circle cx="160" cy="92" r="58" fill={g(useU(), "glow")} className="ca-pulse" />
        <E n="ledger" x={160} y={88} s={84} />
        <E n="laptop" x={52} y={48} s={60} />
        <E n="mobile-phone" x={270} y={46} s={50} />
        <E n="desktop-computer" x={48} y={132} s={56} />
        <E n="laptop" x={272} y={132} s={60} />
      </>
    ),
  lockKey: () => (
    <>
      <circle cx="176" cy="88" r="64" fill={g(useU(), "glow")} />
      {[["x²", 60, 40], ["π", 250, 36], ["7", 286, 112], ["∑", 34, 122], ["01", 236, 158]].map(([t, x, y], i) => (
        <text key={i} x={x} y={y} fontSize="18" fontWeight="900" fill="#fff" opacity="0.85" className="ca-float" style={{ animationDelay: `${-i * 0.6}s` }}>{t}</text>
      ))}
      <E n="locked" x={182} y={88} s={100} className="ca-click" />
      <g className="ca-insert"><E n="key" x={74} y={104} s={70} rot={-45} shadow={false} /></g>
    </>
  ),
  coinCloud: () => {
    const tones: Tone[] = ["purple", "mint", "sky", "peach", "lilac", "pink", "butter", "mint", "sky", "purple", "peach", "lilac"];
    const pts = [[146, 50, 15], [184, 34, 12], [222, 46, 18], [262, 30, 11], [290, 60, 14], [160, 92, 12], [200, 84, 20], [246, 86, 15], [286, 104, 13], [180, 128, 14], [224, 128, 16], [266, 140, 11]];
    return (
      <>
        <E n="1st-place-medal" x={74} y={96} s={84} />
        {pts.map(([x, y, r], i) => (
          <g key={i} className="ca-popin" style={{ animationDelay: `${i * 0.18}s` }}>
            <Coin x={x} y={y} r={r} tone={tones[i]} glyph={i === 6 ? "sol" : "none"} />
          </g>
        ))}
      </>
    );
  },
  swing: () => (
    <>
      <E n="roller-coaster" x={96} y={92} s={120} />
      <E n="chart-increasing" x={222} y={68} s={66} className="ca-updown" />
      <E n="chart-decreasing" x={250} y={128} s={66} className="ca-updown ca-alt" />
      <Tag x={262} y={24} text="example" tone="ink" size={9} />
    </>
  ),
  blocks: ({ v = "chain" }) => {
    const tamper = v === "tamper";
    const xs = [48, 124, 200, 276];
    return (
      <>
        {xs.slice(0, 3).map((x, i) =>
          tamper && i >= 1 ? <E key={i} n="cross-mark" x={x + 38} y={100} s={22} shadow={false} /> : <E key={i} n="link" x={x + 38} y={100} s={34} shadow={false} rot={-30} />,
        )}
        {xs.map((x, i) => (
          <g key={i} className={!tamper && i === 3 ? "ca-drop" : tamper && i === 1 ? "ca-shake" : undefined}>
            <E n="package" x={x} y={94} s={64} o={tamper && i > 1 ? 0.45 : 1} />
          </g>
        ))}
        {tamper && <E n="memo" x={124} y={54} s={40} shadow={false} rot={-10} />}
        {tamper && <Tag x={124} y={28} text="edited" tone="pink" size={10} />}
        {!tamper && <g className="ca-tick" style={{ animationDelay: "0.9s" }}><Badge x={294} y={66} r={9} /></g>}
      </>
    );
  },
  lookup: () => (
    <>
      <E n="scroll" x={104} y={92} s={130} />
      {["7xKq…f3a", "Bz9m…21c", "4hTe…9wd"].map((r, i) => (
        <text key={i} x="76" y={82 + i * 16} fontSize="9" fontWeight="800" fill={T.ink[0]} fontFamily="ui-monospace, monospace">{r}</text>
      ))}
      <g className="ca-scan"><E n="magnifying-glass-tilted-left" x={134} y={96} s={62} shadow={false} /></g>
      <E n="red-question-mark" x={252} y={78} s={40} className="ca-bob" />
      <E n="red-question-mark" x={286} y={112} s={32} className="ca-bob ca-d1" />
    </>
  ),
  nodes: ({ v = "noboss" }) => {
    const down = v === "down";
    const ring = Array.from({ length: 6 }, (_, i) => {
      const a = (Math.PI * 2 * i) / 6 - Math.PI / 2;
      return [160 + Math.cos(a) * 112, 90 + Math.sin(a) * 58] as [number, number];
    });
    const kinds = ["desktop-computer", "laptop", "mobile-phone"];
    return (
      <>
        {ring.map(([x, y], i) => {
          const [nx, ny] = ring[(i + 1) % 6];
          const off = down && (i === 0 || i === 1);
          return <Link2 key={i} x1={x} y1={y} x2={nx} y2={ny} on={!off} flow={!off} />;
        })}
        {down ? <circle cx="160" cy="90" r="40" fill={g(useU(), "mintglow")} className="ca-pulse" /> : <><E n="crown" x={160} y={90} s={56} o={0.5} shadow={false} /><Badge x={184} y={104} r={12} ok={false} /></>}
        {ring.map(([x, y], i) => (
          <g key={i} className={down && i === 1 ? "ca-shake" : undefined}>
            <E n={kinds[i % 3]} x={x} y={y} s={42} o={down && i === 1 ? 0.45 : 1} />
            {down && i === 1 && <Badge x={x + 18} y={y - 12} r={8} ok={false} />}
          </g>
        ))}
        {down && <Tag x={160} y={92} text="still running" tone="mint" size={10} />}
      </>
    );
  },
  validators: () => (
    <>
      <circle cx="160" cy="54" r="46" fill={g(useU(), "mintglow")} className="ca-agree" />
      <E n="package" x={160} y={50} s={58} shadow={false} className="ca-float" />
      {[70, 160, 250].map((x, i) => (
        <g key={i}>
          <E n="desktop-computer" x={x} y={130} s={64} />
          <g className="ca-tick" style={{ animationDelay: `${0.3 + i * 0.45}s` }}><Badge x={x + 24} y={98} r={10} /></g>
        </g>
      ))}
    </>
  ),
  wrongSend: () => (
    <>
      <E n="mobile-phone" x={64} y={100} s={90} />
      <E n="hole" x={222} y={122} s={100} shadow={false} />
      <Travel x={100} y={58} dx={122} dy={62} arc={-30}>
        <g className="ca-shrink"><Coin x={0} y={0} r={17} tone="purple" glyph="sol" /></g>
      </Travel>
      <E n="bell" x={270} y={44} s={44} />
      <Badge x={290} y={30} r={10} ok={false} />
    </>
  ),
  capJar: () => (
    <>
      <E n="jar" x={150} y={98} s={140} />
      <g className="ca-fill">
        {[0, 1].map((r) => [-14, 0, 14].map((cx, i) => <Coin key={`${r}${i}`} x={150 + cx + r * 6} y={132 - r * 11} r={10} tone="butter" glyph="none" edge={0.25} />))}
      </g>
      <line x1="96" y1="84" x2="206" y2="84" stroke={T.pink[2]} strokeWidth="3" strokeDasharray="6 5" />
      <Tag x={252} y={84} text="21M max" tone="pink" size={12} />
      <g className="ca-drip"><Coin x={150} y={24} r={9} tone="butter" glyph="none" /></g>
    </>
  ),
  mining: () => (
    <>
      <circle cx="160" cy="44" r="36" fill={g(useU(), "glow")} className="ca-pulse" />
      <E n="package" x={160} y={42} s={50} shadow={false} className="ca-float" />
      {[66, 160, 254].map((x, i) => (
        <g key={i}>
          <E n="desktop-computer" x={x} y={130} s={62} />
          <E n="pick" x={x + 28} y={98} s={30} shadow={false} className="ca-swing" style={{ transformOrigin: "center" }} />
        </g>
      ))}
      <g className="ca-win"><Coin x={160} y={84} r={14} tone="butter" /></g>
    </>
  ),
  slices: () => (
    <>
      <Coin x={70} y={100} r={40} tone="butter" />
      <Ground x={70} y={146} w={90} />
      {[14, 10, 7, 5, 3.5, 2.5].map((r, i) => (
        <g key={i} className="ca-popin" style={{ animationDelay: `${i * 0.2}s` }}>
          <Coin x={134 + i * 22} y={98 - i * 2} r={r} tone="butter" glyph={r > 6 ? "star" : "none"} />
        </g>
      ))}
      <E n="magnifying-glass-tilted-left" x={270} y={74} s={70} shadow={false} />
      <Tag x={160} y={160} text="100 million slices" size={10} />
    </>
  ),
  contract: () => (
    <>
      <E n="package" x={96} y={112} s={88} />
      <E n="scroll" x={214} y={70} s={100} className="ca-float" />
      <E n="gear" x={236} y={138} s={40} shadow={false} className="ca-spin" style={{ transformOrigin: "0 0" }} />
      <E n="gear" x={268} y={124} s={28} shadow={false} className="ca-spin-rev" style={{ transformOrigin: "0 0" }} />
    </>
  ),
  machine: () => (
    <>
      <E n="toolbox" x={160} y={100} s={120} />
      <text x="160" y="110" textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#fff">both pay → swap</text>
      <Travel x={36} y={60} dx={96} dy={30} arc={-20}><Coin x={0} y={0} r={14} tone="butter" /></Travel>
      <Travel x={284} y={60} dx={-96} dy={30} arc={-20}><Coin x={0} y={0} r={14} tone="mint" glyph="T" /></Travel>
      <g className="ca-out-l"><Coin x={80} y={148} r={12} tone="mint" glyph="T" /></g>
      <g className="ca-out-r"><Coin x={240} y={148} r={12} tone="butter" /></g>
    </>
  ),
  appStack: ({ v = "eth" }) => {
    const u = useU();
    const sol = v === "sol";
    const base: Tone = sol ? "purple" : "lilac";
    const items = sol ? ["chains", "video-game", "framed-picture", "trophy"] : ["chains", "video-game", "money-bag"];
    return (
      <>
        <Ground x={160} y={160} w={260} o={0.2} />
        <path d="M30 128 L160 96 L290 128 L160 160 Z" fill={T[base][0]} />
        <path d="M30 128 L160 160 V170 L30 138 Z" fill={g(u, base)} />
        <path d="M290 128 L160 160 V170 L290 138 Z" fill={T[base][2]} />
        {items.map((n, i) => {
          const x = 160 + (i - (items.length - 1) / 2) * (sol ? 58 : 70);
          return <E key={n} n={n} x={x} y={92 - (i % 2) * 8} s={sol ? 56 : 64} className="ca-float" style={{ animationDelay: `${-i * 0.7}s` }} />;
        })}
      </>
    );
  },
  gas: () => (
    <>
      <E n="fuel-pump" x={80} y={96} s={110} />
      {dots("M126 110 Q160 150 196 118")}
      <E n="gear" x={232} y={98} s={76} shadow={false} className="ca-spin" style={{ transformOrigin: "0 0" }} />
      <Ground x={232} y={146} w={70} />
      <Tag x={86} y={24} text="busy = pricier" size={10} />
    </>
  ),
  speed: () => (
    <>
      {[46, 86, 126].map((y, i) => (
        <g key={i}>
          {[0, 1, 2].map((k) => <path key={k} d={`M${10 + k * 6} ${y + 6 + k * 7} H${60 + (i % 2) * 30}`} stroke="#fff" strokeWidth={5 - k} strokeLinecap="round" strokeDasharray="22 14" className="ca-zoom" opacity={0.9 - k * 0.2} />)}
          <g className="ca-whoosh" style={{ animationDelay: `${-i * 0.6}s` }}><E n="package" x={80 + (i % 2) * 30} y={y + 12} s={36} shadow={false} /></g>
        </g>
      ))}
      <E n="stopwatch" x={244} y={96} s={104} />
      <E n="high-voltage" x={196} y={40} s={34} shadow={false} className="ca-blink" />
    </>
  ),
  balance: ({ v = "fee" }) =>
    v === "cap" ? (
      <>
        <Ground x={160} y={164} w={150} />
        <Balance x={160} y={92} tilt={-10} w={190} left={<g>{[-18, -6, 6, 18, -12, 0, 12, -6, 6, 0].map((cx, i) => <Coin key={i} x={cx} y={-2 - Math.floor(i / 4) * 7 - (i >= 8 ? 4 : 0)} r={7} tone="sky" glyph="none" edge={0.3} />)}</g>} right={<Coin x={0} y={-12} r={18} tone="butter" />} />
        <Tag x={160} y={24} text="compare totals, not prices" size={10} />
      </>
    ) : (
      <>
        <E n="balance-scale" x={150} y={100} s={150} />
        <E n="video-game" x={84} y={84} s={44} shadow={false} />
        <Coin x={216} y={90} r={3.5} tone="butter" glyph="none" />
        <E n="magnifying-glass-tilted-left" x={270} y={60} s={60} shadow={false} />
      </>
    ),
  stake: () => (
    <>
      <E n="locked" x={130} y={110} s={90} />
      <g className="ca-settle"><Coin x={126} y={56} r={24} tone="purple" glyph="sol" /></g>
      <E n="desktop-computer" x={254} y={120} s={70} />
      {dots("M180 116 H218")}
      <E n="sparkles" x={70} y={52} s={36} shadow={false} className="ca-twinkle-pop" />
    </>
  ),
  nativeCoins: () => (
    <>
      {([[70, "sky", "butter", "star"], [160, "lilac", "peach", "1"], [250, "purple", "purple", "sol"]] as const).map(([x, , coin, glyph], i) => (
        <g key={i}>
          <E n="package" x={x} y={118} s={78} />
          <g className="ca-float" style={{ animationDelay: `${-i * 0.8}s` }}><Coin x={x} y={68} r={22} tone={coin} glyph={glyph} /></g>
        </g>
      ))}
      <Tag x={160} y={24} text="each chain's own coin" size={10} />
    </>
  ),
  tokens: () => (
    <>
      <E n="package" x={140} y={108} s={130} />
      {(["mint", "pink", "sky", "butter", "peach", "lilac"] as Tone[]).map((t, i) => (
        <g key={i} className="ca-popin" style={{ animationDelay: `${i * 0.2}s` }}>
          <Coin x={98 + (i % 3) * 34 + Math.floor(i / 3) * 14} y={60 + Math.floor(i / 3) * 16} r={12} tone={t} glyph="T" tilt={0.5} />
        </g>
      ))}
      <E n="gear" x={268} y={50} s={50} shadow={false} className="ca-spin" style={{ transformOrigin: "0 0" }} />
    </>
  ),
  peg: ({ v = "hold" }) => {
    const slip = v === "slip";
    return (
      <>
        <E n="money-bag" x={110} y={124} s={70} o={slip ? 0.45 : 1} />
        <E n="dollar-banknote" x={190} y={130} s={60} o={slip ? 0.35 : 1} />
        <line x1="30" y1="58" x2="290" y2="58" stroke={T.mint[2]} strokeWidth="3" strokeDasharray="7 6" />
        <Tag x={266} y={40} text="$1" tone="mint" size={11} />
        <g className={slip ? "ca-sink" : "ca-hover"}><Coin x={152} y={slip ? 72 : 48} r={24} tone="mint" glyph="$" /></g>
        {slip && <E n="warning" x={222} y={84} s={36} shadow={false} />}
      </>
    );
  },
  priceTag: () => (
    <>
      <Coin x={88} y={100} r={28} tone="butter" />
      <Ground x={88} y={140} w={70} />
      <g className="ca-swing" style={{ transformOrigin: "120px 80px" }}><E n="label" x={138} y={110} s={50} shadow={false} /></g>
      <E n="money-bag" x={250} y={112} s={90} o={0.3} />
      <E n="red-question-mark" x={250} y={64} s={40} shadow={false} className="ca-bob" />
    </>
  ),
  supply: () => (
    <>
      <E n="package" x={110} y={110} s={110} />
      {[0, 1].map((r) => Array.from({ length: 4 - r }, (_, i) => <Coin key={`${r}${i}`} x={80 + i * 20 + r * 10} y={66 - r * 10} r={10} tone={(["butter", "mint", "sky"] as Tone[])[(i + r) % 3]} glyph="none" />))}
      <E n="locked" x={256} y={116} s={70} o={0.7} />
      <Tag x={110} y={24} text="tradable right now" tone="mint" size={10} />
    </>
  ),
  marketCap: () => (
    <>
      <Coin x={46} y={104} r={20} tone="butter" />
      <text x="88" y="112" fontSize="22" fontWeight="900" fill={T.lilac[2]}>×</text>
      {[0, 1, 2].map((r) => Array.from({ length: 4 - r }, (_, i) => <Coin key={`${r}${i}`} x={124 + i * 18 + r * 9} y={124 - r * 12} r={10} tone="butter" glyph="none" />))}
      <path d="M190 106 H214 l-6 -6 M214 106 l-6 6" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <E n="money-bag" x={262} y={100} s={96} className="ca-grow-up" />
      <Tag x={262} y={24} text="total value" size={10} />
    </>
  ),
  crackSign: ({ a = "Guaranteed profit!" }) => (
    <>
      <g className="ca-split-l"><E n="chart-increasing" x={110} y={92} s={120} rot={-6} /></g>
      <path d="M160 34 l-10 30 l12 18 l-10 30" stroke={T.ink[1]} strokeWidth="3" fill="none" />
      <Tag x={160} y={28} text={a} tone="butter" size={12} />
      <E n="cross-mark" x={240} y={100} s={64} className="ca-popin" />
    </>
  ),
  maskTrail: () => (
    <>
      <E n="performing-arts" x={78} y={92} s={100} className="ca-float" />
      {dots("M128 104 Q170 140 204 108 T236 90")}
      {[[146, 118], [180, 122], [212, 100]].map(([x, y], i) => <g key={i} className="ca-blink" style={{ animationDelay: `${i * 0.4}s` }}><Coin x={x} y={y} r={7} tone="butter" glyph="none" /></g>)}
      <E n="identification-card" x={266} y={88} s={80} />
    </>
  ),
  coaster: () => (
    <>
      <E n="roller-coaster" x={150} y={96} s={150} />
      <E n="chart-decreasing" x={266} y={118} s={56} />
      <Tag x={250} y={28} text="both ways" size={10} />
    </>
  ),
  steps: () => (
    <>
      {dots("M58 134 Q110 120 160 112 T262 86")}
      <Disc x={58} y={134} w={78} tone="sky" />
      <Disc x={160} y={112} w={78} tone="mint" />
      <Disc x={262} y={88} w={78} tone="butter" />
      <E n="open-book" x={58} y={112} s={56} shadow={false} className="ca-float" />
      <E n="video-game" x={160} y={90} s={56} shadow={false} className="ca-float ca-d1" />
      <text x="160" y="62" textAnchor="middle" fontSize="9" fontWeight="900" fill={T.mint[2]}>PLAY MONEY</text>
      <E n="shield" x={262} y={62} s={56} shadow={false} className="ca-float ca-d2" />
    </>
  ),
  trophy: () => (
    <>
      <circle cx="160" cy="80" r="70" fill={g(useU(), "glow")} className="ca-pulse" />
      <E n="trophy" x={160} y={92} s={120} className="ca-float" />
      <E n="confetti-ball" x={62} y={60} s={50} shadow={false} />
      <E n="sparkles" x={262} y={48} s={44} shadow={false} className="ca-twinkle-pop" />
      <Coin x={250} y={140} r={13} tone="purple" glyph="sol" />
    </>
  ),
};

export function FluentArt({ scene, props = {}, label }: { scene: PremiumName; props?: PProps; label: string }) {
  const u = "f" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const S = F[scene];
  return (
    <Canvas u={u} label={label}>
      <S {...props} />
    </Canvas>
  );
}
export const FLUENT_CREDIT = "Fluent Emoji by Microsoft (MIT)";
