// Premium story scenes, part B (World 1: Ethereum, Solana, coins and tokens, market cap, myths).
import type { ReactNode } from "react";
import { T, INK, g, useU, Ground, Coin, CoinStack, Slab, Cube, Tag, Padlock, Server, Avatar, Badge, SolMark, starPath, type Tone } from "./kit";
import { Banknote, Jar, Gear, Pump, Stopwatch, Billboard, Mask, Trophy, Book, GamePad, Frame, Balance, Spark, Magnifier } from "./objects";
import { Travel, type PScene } from "./scenesA";

/** A code window floating above things: title dots and coloured code lines. */
function CodeWindow({ x, y, w = 120, h = 74, lines = 4, text }: { x: number; y: number; w?: number; h?: number; lines?: number; text?: string }) {
  const u = useU();
  const cols = [T.mint[1], T.butter[1], T.sky[1], T.pink[1], T.lilac[1]];
  return (
    <g filter={g(u, "lift")}>
      <rect x={x} y={y} width={w} height={h} rx="12" fill={g(u, "screen")} />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={x + 12 + i * 9} cy={y + 11} r="3" fill={[T.pink[1], T.butter[1], T.mint[1]][i]} />
      ))}
      {text ? (
        <text x={x + w / 2} y={y + h / 2 + 10} textAnchor="middle" fontSize="11" fontWeight="800" fill="#fff" fontFamily="ui-monospace, monospace">
          {text}
        </text>
      ) : (
        Array.from({ length: lines }, (_, i) => (
          <g key={i} className="ca-type" style={{ animationDelay: `${i * 0.35}s` }}>
            <rect x={x + 12 + (i % 2) * 10} y={y + 24 + i * 11} width={12} height="5" rx="2.5" fill={cols[i % 5]} />
            <rect x={x + 28 + (i % 2) * 10} y={y + 24 + i * 11} width={w * (0.25 + ((i * 37) % 30) / 100)} height="5" rx="2.5" fill="#6b5f99" />
          </g>
        ))
      )}
    </g>
  );
}

/* 17. Ethereum runs programs: a block opens and a code window rises out of it; gears turn. */
export const contract: PScene = () => (
  <>
    <Ground x={110} y={158} w={100} />
    <Cube x={110} y={92} s={34} tone="lilac" />
    <path d="M110 92 L140 62" stroke="#fff" strokeWidth="2.5" strokeDasharray="2 5" opacity="0.8" />
    <g className="ca-float">
      <CodeWindow x={150} y={26} w={136} h={84} lines={5} />
    </g>
    <Gear x={226} y={136} r={18} tone="butter" spin />
    <Gear x={256} y={122} r={12} tone="mint" spin rev />
  </>
);

/* 18. A smart contract as a machine: both sides pay in, it swaps them out. */
export const machine: PScene = () => {
  const u = useU();
  return (
    <>
      <Ground x={160} y={160} w={120} />
      <rect x="112" y="30" width="100" height="124" rx="18" fill={T.purple[2]} />
      <rect x="108" y="26" width="100" height="124" rx="18" fill={g(u, "purple")} />
      <rect x="118" y="36" width="80" height="54" rx="10" fill={g(u, "screen")} />
      <text x="158" y="58" textAnchor="middle" fontSize="9.5" fontWeight="800" fill={T.mint[1]} fontFamily="ui-monospace, monospace">
        if both pay
      </text>
      <text x="158" y="74" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#fff" fontFamily="ui-monospace, monospace">
        → swap
      </text>
      <rect x="120" y="100" width="22" height="6" rx="3" fill={T.ink[2]} />
      <rect x="174" y="100" width="22" height="6" rx="3" fill={T.ink[2]} />
      <rect x="128" y="120" width="60" height="18" rx="7" fill={T.ink[2]} />
      <path d="M112 30 h40 l-44 60 z" fill="#fff" opacity="0.18" />
      <Gear x={158} y={129} r={7} tone="butter" spin />
      {/* in */}
      <Travel x={44} y={70} dx={86} dy={30} arc={-20}>
        <Coin x={0} y={0} r={14} tone="butter" />
      </Travel>
      <Travel x={276} y={70} dx={-90} dy={30} arc={-20}>
        <Coin x={0} y={0} r={14} tone="mint" glyph="T" />
      </Travel>
      {/* out, swapped */}
      <g className="ca-out-l">
        <Coin x={92} y={142} r={12} tone="mint" glyph="T" />
      </g>
      <g className="ca-out-r">
        <Coin x={228} y={142} r={12} tone="butter" />
      </g>
      <Avatar x={34} y={132} r={18} tone="sky" />
      <Avatar x={286} y={132} r={18} tone="peach" skin="#c98b62" />
    </>
  );
};

/* 19. Apps stacked on a chain: tiles stand on a platform (v "eth" or v "sol"). */
export const appStack: PScene = ({ v = "eth" }) => {
  const u = useU();
  const sol = v === "sol";
  const base: Tone = sol ? "purple" : "lilac";
  const tile = (x: number, y: number, tone: Tone, kid: ReactNode, i: number) => (
    <g className="ca-float" style={{ animationDelay: `${-i * 0.7}s` }}>
      <Slab x={x - 30} y={y} w={60} h={54} d={8} tone={tone} r={14}>
        <g transform={`translate(${x} ${y + 27})`}>{kid}</g>
      </Slab>
    </g>
  );
  const swap = (
    <g>
      <path d="M-12 -8 h22 l-6 -6 M12 8 h-22 l6 6" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
  return (
    <>
      <Ground x={160} y={160} w={260} o={0.2} />
      <path d="M30 128 L160 96 L290 128 L160 160 Z" fill={T[base][0]} />
      <path d="M30 128 L160 160 V170 L30 138 Z" fill={g(u, base)} />
      <path d="M290 128 L160 160 V170 L290 138 Z" fill={T[base][2]} />
      {sol ? (
        <g transform="translate(160 128) scale(1 0.5) rotate(45)" opacity="0.35">
          <SolMark s={1.6} fill={T.purple[2]} />
        </g>
      ) : (
        <g transform="translate(160 128) scale(1.4 0.7)" opacity="0.4">
          <circle r="10" fill="none" stroke={T.lilac[2]} strokeWidth="3" />
        </g>
      )}
      {tile(sol ? 78 : 92, 62, "mint", swap, 0)}
      {tile(sol ? 134 : 160, 50, "sky", <GamePad x={0} y={0} s={0.7} tone="peach" />, 1)}
      {sol ? tile(190, 50, "butter", <Frame x={0} y={0} s={0.7} />, 2) : tile(228, 62, "butter", <Jar x={0} y={4} s={0.42} lid="purple" id="appjar"><CoinStack x={0} y={24} n={3} r={14} /></Jar>, 2)}
      {sol && tile(246, 62, "pink", <path d={starPath(0, 0, 13)} fill="#fff" />, 3)}
    </>
  );
};

/* 20. Gas: a pump fuels the contract's gears; the gauge runs high when busy. */
export const gas: PScene = () => (
  <>
    <Ground x={86} y={160} w={80} />
    <Pump x={84} y={112} s={1.05} level={0.85} />
    <path d="M128 110 Q160 150 196 118" fill="none" stroke={T.ink[1]} strokeWidth="6" strokeLinecap="round" />
    <path d="M128 110 Q160 150 196 118" fill="none" stroke={T.butter[1]} strokeWidth="2.5" strokeDasharray="3 7" strokeLinecap="round" className="ca-flow" />
    <Ground x={236} y={160} w={90} />
    <Gear x={226} y={96} r={30} tone="lilac" spin />
    <Gear x={270} y={128} r={18} tone="mint" spin rev />
    <Tag x={86} y={28} text="busy = pricier" size={10} />
  </>
);

/* 21. Built for speed: blocks whoosh past a stopwatch that barely moves. */
export const speed: PScene = () => (
  <>
    {[0, 1, 2].map((i) => {
      const y = 46 + i * 40;
      const x = 40 + (i % 2) * 34;
      return (
        <g key={i}>
          {[0, 1, 2].map((k) => (
            <path key={k} d={`M${x - 64 + k * 6} ${y + 16 + k * 8} H${x - 22}`} stroke="#fff" strokeWidth={5 - k} strokeLinecap="round" opacity={0.9 - k * 0.2} className="ca-zoom" strokeDasharray="22 14" />
          ))}
          <g className="ca-whoosh" style={{ animationDelay: `${-i * 0.6}s` }}>
            <Cube x={x} y={y} s={20} tone={(["purple", "mint", "sky"] as Tone[])[i]} />
          </g>
        </g>
      );
    })}
    <Ground x={244} y={158} w={80} />
    <Stopwatch x={244} y={100} r={40} tone="mint" />
  </>
);

/* 22. Balance: a tiny fee next to what it pays for (v "fee"), or a cheap pile outweighing one pricey coin (v "cap"). */
export const balance: PScene = ({ v = "fee" }) => {
  if (v === "cap")
    return (
      <>
        <Ground x={160} y={164} w={150} />
        <Balance
          x={160}
          y={92}
          tilt={-10}
          w={190}
          left={
            <g>
              {[-18, -6, 6, 18, -12, 0, 12, -6, 6, 0].map((cx, i) => (
                <Coin key={i} x={cx} y={-2 - Math.floor(i / 4) * 7 - (i >= 8 ? 4 : 0)} r={7} tone="sky" glyph="none" edge={0.3} />
              ))}
            </g>
          }
          right={<Coin x={0} y={-12} r={18} tone="butter" />}
        />
        <Tag x={160} y={24} text="compare totals, not prices" size={10} />
      </>
    );
  return (
    <>
      <Ground x={160} y={164} w={150} />
      <Balance x={160} y={92} tilt={-7} w={190} left={<GamePad x={0} y={-12} s={0.9} tone="sky" />} right={<Coin x={0} y={-3} r={3.5} tone="butter" glyph="none" />} />
      <Magnifier x={262} y={56} r={20} id="fee">
        <g transform="translate(262 58)">
          <Coin x={0} y={0} r={10} tone="butter" glyph="none" />
        </g>
      </Magnifier>
    </>
  );
};

/* 23. SOL is staked: the coin locks into a vault next to a validator, rewards spark. */
export const stake: PScene = () => (
  <>
    <Ground x={130} y={160} w={140} />
    <Slab x={70} y={104} w={120} h={42} d={12} tone="lilac" r={14}>
      <g transform="translate(130 124)">
        <circle r="13" fill={T.lilac[2]} />
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <rect key={a} x="-2" y="-12" width="4" height="7" rx="2" fill="#fff" opacity="0.8" transform={`rotate(${a})`} />
        ))}
      </g>
    </Slab>
    <g className="ca-settle">
      <Coin x={118} y={84} r={24} tone="purple" glyph="sol" />
    </g>
    <Padlock x={168} y={86} s={0.62} tone="butter" />
    <Ground x={252} y={160} w={50} />
    <Server x={252} y={126} s={0.85} />
    <path d="M196 120 H228" stroke="#fff" strokeWidth="3" strokeDasharray="2 6" strokeLinecap="round" className="ca-flow" />
    <Spark x={92} y={50} tone="mint" />
    <Spark x={146} y={42} tone="butter" delay={0.8} />
    <Spark x={278} y={64} tone="mint" delay={1.4} />
  </>
);

/* 24. Coins: each chain has its own money sitting on top of it. */
export const nativeCoins: PScene = () => {
  const chains: [number, Tone, Tone, "star" | "1" | "sol"][] = [
    [70, "sky", "butter", "star"],
    [160, "lilac", "peach", "1"],
    [250, "purple", "purple", "sol"],
  ];
  return (
    <>
      {chains.map(([x, base, coin, glyph], i) => (
        <g key={i}>
          <Ground x={x} y={162} w={70} />
          <Cube x={x} y={82} s={34} tone={base} />
          <g className="ca-float" style={{ animationDelay: `${-i * 0.8}s` }}>
            <Coin x={x} y={74} r={22} tone={coin} glyph={glyph} />
          </g>
        </g>
      ))}
      <Tag x={160} y={24} text="each chain's own coin" size={10} />
    </>
  );
};

/* 25. Tokens ride on someone else's chain: a contract gear mints small token chips onto a big platform. */
export const tokens: PScene = () => {
  const tones: Tone[] = ["mint", "pink", "sky", "butter", "peach", "lilac", "mint", "sky"];
  return (
    <>
      <Ground x={160} y={166} w={220} />
      <Cube x={150} y={54} s={52} tone="purple" />
      {tones.map((t, i) => {
        const col = i % 4;
        const row = Math.floor(i / 4);
        const x = 150 + (col - 1.5) * 26 + (row ? -10 : 10);
        const y = 78 + row * 16 - Math.abs(col - 1.5) * 4;
        return (
          <g key={i} className="ca-popin" style={{ animationDelay: `${i * 0.2}s` }}>
            <Coin x={x} y={y} r={12} tone={t} glyph="T" tilt={0.5} />
          </g>
        );
      })}
      <Gear x={262} y={48} r={20} tone="butter" spin />
      <path d="M244 64 Q220 80 200 84" stroke="#fff" strokeWidth="3" strokeDasharray="2 6" fill="none" strokeLinecap="round" className="ca-flow" />
    </>
  );
};

/* 26. Stablecoin peg: a $ coin rests on the $1 line, held up by a vault of reserves (v "hold"), or slips when the vault is empty (v "slip"). */
export const peg: PScene = ({ v = "hold" }) => {
  const u = useU();
  const slip = v === "slip";
  return (
    <>
      <Ground x={150} y={166} w={150} />
      <Slab x={84} y={110} w={132} h={44} d={12} tone={slip ? "grey" : "sky"} r={12} />
      <g clipPath={`url(#${u}-vault)`}>
        <clipPath id={`${u}-vault`}>
          <rect x="94" y="118" width="112" height="30" rx="6" />
        </clipPath>
        <rect x="94" y="118" width="112" height="30" rx="6" fill={T.ink[1]} />
        {!slip && [0, 1, 2].map((i) => <Banknote key={i} x={120 + i * 30} y={138 - (i % 2) * 4} s={0.5} rot={-4 + i * 4} />)}
        {slip && <Banknote x={182} y={142} s={0.45} rot={10} />}
      </g>
      {slip && <path d="M146 110 l6 12 l-5 8 l7 14" stroke={INK} strokeWidth="2.2" fill="none" />}
      <rect x="146" y="82" width="10" height="28" rx="3" fill={slip ? T.grey[2] : T.sky[2]} transform={slip ? "rotate(8 151 110)" : undefined} />
      <line x1="40" y1="58" x2="282" y2="58" stroke={T.mint[2]} strokeWidth="3" strokeDasharray="7 6" />
      <Tag x={260} y={40} text="$1" tone="mint" size={11} />
      <g className={slip ? "ca-sink" : "ca-hover"}>
        <Coin x={151} y={slip ? 70 : 48} r={24} tone="mint" glyph="$" />
      </g>
      {slip && <Badge x={186} y={90} r={10} ok={false} />}
    </>
  );
};

/* 27. Price is one coin: a price tag on a single coin; how big the whole pile is stays a question. */
export const priceTag: PScene = () => {
  const u = useU();
  return (
    <>
      <Ground x={92} y={160} w={90} />
      <Slab x={56} y={120} w={72} h={24} d={10} tone="lilac" />
      <Coin x={92} y={100} r={24} tone="butter" />
      <g className="ca-swing" style={{ transformOrigin: "118px 84px" }}>
        <path d="M108 88 Q122 88 128 102" stroke={T.ink[0]} strokeWidth="1.6" fill="none" />
        <g transform="translate(140 108) rotate(14)">
          <path d="M-14 -12 h30 v24 h-30 l-10 -12 z" fill={g(u, "pink")} />
          <circle cx="-14" cy="0" r="3" fill="#fff" />
          <rect x="-6" y="-5" width="16" height="4" rx="2" fill="#fff" opacity="0.9" />
          <rect x="-6" y="2" width="10" height="3" rx="1.5" fill="#fff" opacity="0.6" />
        </g>
      </g>
      <Ground x={250} y={160} w={110} o={0.1} />
      <g opacity="0.85">
        {Array.from({ length: 3 }, (_, row) =>
          Array.from({ length: 4 - row }, (_, i) => (
            <g key={`${row}${i}`}>
              <path d={`M${200 + i * 32 + row * 16 - 15} ${146 - row * 20} v6 a15 6.5 0 0 0 30 0 v-6`} fill="#fff" opacity="0.35" />
              <ellipse cx={200 + i * 32 + row * 16} cy={146 - row * 20} rx="15" ry="6.5" fill="#fff" fillOpacity="0.5" stroke="#fff" strokeWidth="2" strokeDasharray="4 3" />
            </g>
          )),
        )}
      </g>
      <g className="ca-bob">
        <circle cx="248" cy="58" r="16" fill="#fff" />
        <text x="248" y="65" textAnchor="middle" fontSize="20" fontWeight="900" fill={T.purple[1]}>
          ?
        </text>
      </g>
    </>
  );
};

/* 28. Circulating supply: an open tray of coins you can trade now, next to a locked crate that isn't out yet. */
export const supply: PScene = () => {
  const u = useU();
  return (
    <>
      <Ground x={110} y={164} w={170} />
      <path d="M30 108 H190 L178 150 H42 Z" fill={g(u, "wood")} />
      <path d="M30 108 H190 L186 116 H34 Z" fill={T.wood[0]} />
      {[0, 1, 2].map((r) =>
        Array.from({ length: 6 - r }, (_, i) => <Coin key={`${r}${i}`} x={50 + i * 24 + r * 12} y={104 - r * 12} r={11} tone={(["butter", "mint", "sky"] as Tone[])[(i + r) % 3]} glyph="none" edge={0.28} />),
      )}
      <rect x="46" y="124" width="128" height="4" rx="2" fill={T.wood[2]} opacity="0.6" />
      <Ground x={256} y={160} w={70} />
      <g opacity="0.75">
        <Slab x={222} y={96} w={70} h={52} d={10} tone="grey" r={10} />
      </g>
      <Padlock x={258} y={112} s={0.7} tone="lilac" />
      <Tag x={110} y={36} text="tradable right now" tone="mint" size={10} />
    </>
  );
};

/* 29. Market cap: one coin, times the whole pile, makes one big block of value. */
export const marketCap: PScene = () => {
  const u = useU();
  return (
    <>
      <Ground x={50} y={136} w={40} />
      <Coin x={50} y={110} r={20} tone="butter" />
      <circle cx="96" cy="108" r="13" fill={g(u, "lilac-ball")} />
      <path d="M90 102 l12 12 M102 102 l-12 12" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
      <Ground x={150} y={144} w={70} />
      {[0, 1, 2].map((r) =>
        Array.from({ length: 4 - r }, (_, i) => <Coin key={`${r}${i}`} x={124 + i * 18 + r * 9} y={128 - r * 12} r={10} tone="butter" glyph="none" edge={0.3} />),
      )}
      <path d="M190 108 H214 l-6 -6 M214 108 l-6 6" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Ground x={262} y={160} w={90} />
      <g className="ca-grow-up">
        <Cube x={262} y={36} s={38} tone="butter">
          <path d={starPath(262, 58, 12)} fill="#fff" opacity="0.9" transform="translate(262 58) scale(1 0.6) translate(-262 -58)" />
        </Cube>
      </g>
      <Tag x={262} y={24} text="total value" size={10} />
    </>
  );
};

/* 30. Myth: guaranteed profit. The sign cracks in two. */
export const crackSign: PScene = ({ a = "Guaranteed profit!" }) => (
  <>
    <Ground x={160} y={164} w={180} />
    <Billboard x={160} y={74} w={196} h={66} text={a} crack />
    <Spark x={150} y={40} tone="pink" />
    <Spark x={176} y={112} tone="pink" delay={0.7} />
    <Avatar x={44} y={138} r={20} tone="sky" mood="wow" />
  </>
);

/* 31. Myth: it's anonymous. The mask cracks; a trail of payments leads to an ID card. */
export const maskTrail: PScene = () => {
  const u = useU();
  return (
    <>
      <Ground x={80} y={150} w={90} />
      <g className="ca-float">
        <Mask x={80} y={90} s={1.45} crack />
      </g>
      <path d="M128 104 Q170 140 204 108 T250 84" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="1 10" strokeLinecap="round" className="ca-flow" />
      {[
        [140, 116],
        [176, 122],
        [210, 100],
      ].map(([x, y], i) => (
        <g key={i} className="ca-blink" style={{ animationDelay: `${i * 0.4}s` }}>
          <Coin x={x} y={y} r={7} tone="butter" glyph="none" />
        </g>
      ))}
      <Ground x={262} y={132} w={70} />
      <g filter={g(u, "lift")}>
        <rect x="222" y="58" width="80" height="56" rx="10" fill="#fff" />
      </g>
      <rect x="222" y="58" width="80" height="14" rx="7" fill={g(u, "sky")} />
      <rect x="222" y="65" width="80" height="7" fill={T.sky[1]} />
      <Avatar x={246} y={94} r={13} tone="lilac" />
      <rect x="266" y="84" width="28" height="5" rx="2.5" fill={T.ink[0]} opacity="0.6" />
      <rect x="266" y="94" width="20" height="5" rx="2.5" fill={T.grey[2]} />
      <rect x="266" y="103" width="24" height="5" rx="2.5" fill={T.grey[2]} />
    </>
  );
};

/* 32. Myth: it only goes up. A rollercoaster with a big drop; a coin cart rides it. */
export const coaster: PScene = () => {
  const track = "M14 150 C60 150 70 40 120 40 C160 40 160 150 196 150 C220 150 230 80 262 80 C286 80 292 120 306 120";
  return (
    <>
      {[60, 100, 140, 180, 220, 260].map((x) => (
        <rect key={x} x={x} y={x === 180 ? 150 : 80 + Math.abs(x - 140) / 3} width="5" height="100" fill={T.lilac[1]} opacity="0.6" />
      ))}
      <path d={track} fill="none" stroke={T.purple[2]} strokeWidth="9" strokeLinecap="round" />
      <path d={track} fill="none" stroke={T.purple[0]} strokeWidth="3" strokeLinecap="round" strokeDasharray="6 8" />
      <g className="ca-ride" style={{ offsetPath: `path("${track}")` }}>
        <g transform="translate(0 -14)">
          <rect x="-14" y="-6" width="28" height="14" rx="5" fill={T.pink[1]} />
          <Coin x={0} y={-8} r={9} tone="butter" />
        </g>
      </g>
      <Tag x={238} y={28} text="both ways" size={10} />
    </>
  );
};

/* 33. Learn first: three stepping stones — learn, practise with play money, a hard limit. */
export const steps: PScene = () => {
  const u = useU();
  const stone = (x: number, y: number, tone: Tone) => (
    <g>
      <Ground x={x} y={y + 30} w={80} o={0.16} />
      <ellipse cx={x} cy={y + 12} rx={40} ry={13} fill={T[tone][2]} />
      <ellipse cx={x} cy={y + 6} rx={40} ry={13} fill={g(u, tone)} />
    </g>
  );
  return (
    <>
      <path d="M58 134 Q110 120 160 112 T262 86" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="2 8" strokeLinecap="round" className="ca-flow" />
      {stone(58, 128, "sky")}
      {stone(160, 106, "mint")}
      {stone(262, 82, "butter")}
      <g className="ca-float">
        <Book x={58} y={112} s={0.8} tone="sky" />
      </g>
      <g className="ca-float ca-d1">
        <GamePad x={160} y={92} s={0.85} tone="lilac" />
        <text x="160" y="72" textAnchor="middle" fontSize="9" fontWeight="900" fill={T.mint[2]}>
          PLAY MONEY
        </text>
      </g>
      <g className="ca-float ca-d2">
        <Jar x={262} y={50} s={0.72} lid="pink" id="limit">
          <CoinStack x={0} y={26} n={2} r={14} />
        </Jar>
        <line x1="236" y1="46" x2="288" y2="46" stroke={T.pink[2]} strokeWidth="3" strokeDasharray="4 3" />
      </g>
      <Avatar x={40} y={60} r={18} tone="purple" />
    </>
  );
};

/* 34. The big check: trophy on a podium with confetti. */
export const trophy: PScene = () => {
  const u = useU();
  const conf: [number, number, Tone][] = [[70, 40, "mint"], [104, 70, "pink"], [228, 44, "sky"], [252, 84, "butter"], [92, 112, "lilac"], [236, 120, "peach"]];
  return (
    <>
      <circle cx="160" cy="80" r="70" fill={g(u, "glow")} className="ca-pulse" />
      {conf.map(([x, y, t], i) => (
        <g key={i} transform={`rotate(${i * 37} ${x} ${y})`}>
          <rect x={x} y={y} width="8" height="12" rx="2" fill={T[t][1]} className="ca-confetti" style={{ animationDelay: `${i * 0.3}s` }} />
        </g>
      ))}
      <Ground x={160} y={166} w={130} />
      <g className="ca-float">
        <Trophy x={160} y={110} s={1.25} />
      </g>
      <Coin x={74} y={150} r={14} tone="butter" />
      <Coin x={250} y={150} r={12} tone="purple" glyph="sol" />
      <Spark x={120} y={34} />
      <Spark x={206} y={30} delay={0.9} />
    </>
  );
};
