// Lesson-card scenes drawn in code (owner, 2026-12-10: "can you try to do them in code?").
// A small library of reusable, parameterised pictures; src/content/cardArt.ts picks one per card.
// Chart-like scenes are schematics with an "example" tag: no prices, dates or tickers.
import type { ReactNode } from "react";
import { Arrow, Block, Candle, Coin, Cross, Example, FONT, Frame, K, Label, Line, Panel, Person, Pill, Shadow, SolGlyph, Tick, W, star } from "./parts";
import { Ico } from "./icons";

export type SceneProps = { v?: string; a?: string; b?: string; c?: string; d?: string };
type Scene = (p: SceneProps) => ReactNode;

const split = (s?: string) => (s ? s.split("|") : []);

/* ---------- icons in a row: up to four, with labels; v = row | flow | vs | eq ---------- */
const IconRow: Scene = ({ a = "coin|token", b = "", v = "row" }) => {
  const icons = split(a);
  const labels = split(b);
  const n = icons.length;
  const gap = n === 4 ? 72 : n === 3 ? 92 : 120;
  const x0 = 160 - ((n - 1) * gap) / 2;
  return (
    <g>
      {icons.map((ic, i) => {
        const x = x0 + i * gap;
        return (
          <g key={i} className={i === 0 ? "ca-float" : i === 1 ? "ca-float ca-d1" : "ca-float ca-d2"}>
            <Shadow x={x} y={122} w={58} />
            <circle cx={x} cy={80} r="34" fill={K.white} />
            <Ico name={ic} x={x} y={80} s={1.15} />
            {labels[i] && <Pill x={x} y={146} text={labels[i]} />}
          </g>
        );
      })}
      {n > 1 &&
        icons.slice(1).map((_, i) => {
          const x = x0 + i * gap + gap / 2;
          if (v === "flow") return <Arrow key={i} x1={x - 10} y1={80} x2={x + 12} y2={80} color={W.deep} w={4} />;
          if (v === "vs") return <Pill key={i} x={x} y={80} text="vs" fill={K.ink} color={K.white} size={12} />;
          if (v === "eq") return <Pill key={i} x={x} y={80} text="=" fill={K.mint} size={14} />;
          return null;
        })}
    </g>
  );
};

/* ---------- coins: v = pile | sol | stack | cointoken | stable | many ---------- */
const Coins: Scene = ({ v = "pile", a, b }) => {
  if (v === "cointoken")
    return (
      <g>
        <g className="ca-float">
          <Shadow x={95} y={140} w={80} />
          <rect x="45" y="104" width="100" height="22" rx="8" fill={W.deep} />
          <Label x={95} y={120} text={a ?? "own chain"} color={K.white} size={11} />
          <Coin x={95} y={72} r={30} fill={K.purple} edge={K.deep} glyph="sol" ink={K.white} />
          <Pill x={95} y={24} text="coin" />
        </g>
        <g className="ca-float ca-d1">
          <Shadow x={225} y={140} w={80} />
          <rect x="175" y="104" width="100" height="22" rx="8" fill={W.deep} />
          <Label x={225} y={120} text={b ?? "someone's chain"} color={K.white} size={11} />
          <Coin x={225} y={72} r={30} fill={K.mint} edge={K.mintD} glyph="T" />
          <Pill x={225} y={24} text="token" />
        </g>
      </g>
    );
  if (v === "stable")
    return (
      <g>
        <Shadow x={160} y={150} w={120} />
        <rect x="104" y="118" width="112" height="24" rx="8" fill={K.white} />
        <Label x={160} y={135} text={a ?? "reserves"} size={12} />
        <g className="ca-float">
          <Coin x={160} y={74} r={36} fill={K.mintS} edge={K.mintD} glyph="$" />
        </g>
        <Pill x={250} y={52} text={b ?? "aims for $1"} fill={K.mint} />
              </g>
    );
  if (v === "many") {
    const cols = [K.butter, K.mint, K.purple, K.pink, K.sky, K.lilac];
    const edges = [K.butterD, K.mintD, K.deep, K.pinkD, "#1f78c8", "#a98be0"];
    return (
      <g>
        {Array.from({ length: 14 }, (_, i) => {
          const x = 40 + (i % 7) * 40 + (i >= 7 ? 20 : 0);
          const y = i >= 7 ? 116 : 64;
          const r = [18, 12, 22, 10, 15, 20, 9][i % 7];
          return <Coin key={i} x={x} y={y} r={r} fill={cols[i % 6]} edge={edges[i % 6]} glyph={i === 2 ? "sol" : ""} ink={K.white} />;
        })}
        {a && <Pill x={160} y={160} text={a} />}
      </g>
    );
  }
  if (v === "stack")
    return (
      <g>
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <ellipse cx="160" cy={134 - i * 14} rx="40" ry="12" fill={K.butterD} />
            <ellipse cx="160" cy={128 - i * 14} rx="40" ry="12" fill={K.butter} />
          </g>
        ))}
        <Shadow x={160} y={150} w={110} />
        {a && <Pill x={160} y={30} text={a} />}
      </g>
    );
  // pile / sol
  return (
    <g>
      <Shadow x={160} y={150} w={170} />
      <Coin x={118} y={118} r={24} />
      <Coin x={204} y={120} r={22} fill={K.mint} edge={K.mintD} glyph="" />
      <Coin x={160} y={96} r={40} fill={v === "sol" ? K.purple : K.butter} edge={v === "sol" ? K.deep : K.butterD} glyph={v === "sol" ? "sol" : "star"} ink={v === "sol" ? K.white : K.ink} />
      <g className="ca-sparkle">
        <path d={star(234, 52, 10)} fill={K.butter} />
        <path d={star(84, 62, 7)} fill={K.white} />
      </g>
      {a && <Pill x={160} y={30} text={a} />}
    </g>
  );
};

/* ---------- wallet: v = keys | hot | cold | hotcold | backup ---------- */
function WalletShape({ x, y, s = 1, fill = W.main }: { x: number; y: number; s?: number; fill?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-50" y="-30" width="100" height="66" rx="14" fill={W.deep} />
      <rect x="-50" y="-36" width="100" height="66" rx="14" fill={fill} />
      <rect x="14" y="-16" width="42" height="26" rx="10" fill={W.deep} />
      <circle cx="28" cy="-3" r="5" fill={K.white} />
    </g>
  );
}
const Wallet: Scene = ({ v = "keys", a, b }) => {
  if (v === "hotcold")
    return (
      <g>
        <g className="ca-float">
          <Shadow x={95} y={150} w={90} />
          <Ico name="phone" x={95} y={86} s={1.7} />
          <path d="M70 34 q6 -10 0 -18 M95 30 q6 -10 0 -18 M120 34 q6 -10 0 -18" stroke={K.pink} strokeWidth="3" fill="none" strokeLinecap="round" />
          <Pill x={95} y={164} text={a ?? "hot: online"} fill={K.pinkS} />
        </g>
        <g className="ca-float ca-d1">
          <Shadow x={225} y={150} w={90} />
          <rect x="195" y="66" width="60" height="38" rx="10" fill={K.ink} />
          <rect x="203" y="74" width="30" height="12" rx="3" fill={K.mint} />
          <rect x="250" y="78" width="16" height="14" rx="3" fill={K.soft} />
          <path d="M225 30 v26 M214 36 l22 14 M236 36 l-22 14" stroke={K.sky} strokeWidth="3" strokeLinecap="round" />
          <Pill x={225} y={164} text={b ?? "cold: offline"} fill={K.skyS} />
        </g>
      </g>
    );
  if (v === "backup")
    return (
      <g>
        <g opacity="0.9">
          <Ico name="phone" x={80} y={88} s={1.6} />
          <path d="M64 62 l30 50 M96 66 l-26 42" stroke={K.pink} strokeWidth="4" strokeLinecap="round" />
        </g>
        <Arrow x1={118} y1={88} x2={150} y2={88} color={W.deep} />
        <g className="ca-float">
          <rect x="160" y="54" width="66" height="74" rx="8" fill={K.white} />
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x="170" y={66 + i * 12} width={i % 2 ? 36 : 46} height="5" rx="2.5" fill={K.greyD} />
          ))}
        </g>
        <Arrow x1={236} y1={88} x2={262} y2={88} color={W.deep} />
        <WalletShape x={282} y={92} s={0.42} />
        <Pill x={160} y={160} text={a ?? "backup restores it"} fill={K.mint} />
      </g>
    );
  return (
    <g>
      <Shadow x={160} y={152} w={150} />
      <g className="ca-float">
        <WalletShape x={160} y={96} s={1.15} />
        {v === "keys" && <Ico name="key" x={128} y={52} s={1.1} />}
        {v === "hot" && <path d="M120 40 q8 -12 0 -22 M160 36 q8 -12 0 -22" stroke={K.pink} strokeWidth="3" fill="none" strokeLinecap="round" />}
        {v === "cold" && <path d="M160 18 v30 M147 25 l26 16 M173 25 l-26 16" stroke={K.sky} strokeWidth="3" strokeLinecap="round" />}
        {v === "lock" && <Ico name="lock" x={160} y={92} s={1.1} />}
      </g>
      {a && <Pill x={160} y={22} text={a} />}
    </g>
  );
};

/* ---------- keys: v = private | pair | address | public ---------- */
const Keys: Scene = ({ v = "private", a, b }) => {
  const addr = (x: number, y: number, label: string) => (
    <g>
      <rect x={x - 70} y={y - 20} width="140" height="40" rx="12" fill={K.white} />
      <rect x={x - 60} y={y - 4} width="22" height="8" rx="4" fill={W.main} />
      <rect x={x - 34} y={y - 4} width="54" height="8" rx="4" fill={K.greyD} />
      <rect x={x + 24} y={y - 4} width="24" height="8" rx="4" fill={W.main} />
      <Label x={x} y={y - 26} text={label} size={11} color={K.soft} />
    </g>
  );
  if (v === "pair")
    return (
      <g>
        <g className="ca-float">
          <circle cx="76" cy="88" r="38" fill={K.white} />
          <Ico name="key" x={76} y={88} s={1.5} />
          <Pill x={76} y={148} text={a ?? "private key"} fill={K.pinkS} />
        </g>
        <Arrow x1={124} y1={88} x2={170} y2={88} color={W.deep} />
        <path d="M134 108 L160 108" stroke={K.pink} strokeWidth="0" />
        {addr(240, 92, "address")}
        <Cross x={150} y={120} s={10} />
        <Label x={150} y={148} text={b ?? "no way back"} size={10} color={K.soft} />
      </g>
    );
  if (v === "address" || v === "public")
    return (
      <g>
        {addr(160, 86, a ?? "your public address")}
        {v === "public" ? (
          <g className="ca-float">
            <Ico name="eye" x={160} y={140} s={1} />
            <Pill x={232} y={140} text={b ?? "anyone can look"} />
          </g>
        ) : (
          <g className="ca-float">
            <Ico name="coin" x={58} y={140} s={0.8} />
            <Arrow x1={78} y1={140} x2={116} y2={140} color={W.deep} w={4} />
            <Pill x={200} y={140} text={b ?? "safe to share"} fill={K.mint} />
          </g>
        )}
      </g>
    );
  // private
  return (
    <g>
      <Shadow x={160} y={150} w={120} />
      <g className="ca-float">
        <circle cx="160" cy="88" r="50" fill={K.white} />
        <Ico name="key" x={160} y={88} s={2} />
      </g>
      <Pill x={160} y={22} text={a ?? "private key"} fill={K.pinkS} />
      <Pill x={262} y={66} text={b ?? "never share"} fill={K.ink} color={K.white} />
    </g>
  );
};

/* ---------- seed phrase tiles: v = tiles | secret | never | paper ---------- */
const Seed: Scene = ({ v = "tiles", a }) => {
  const tiles = Array.from({ length: 12 }, (_, i) => i);
  const grid = (
    <g>
      {tiles.map((i) => {
        const x = 46 + (i % 4) * 58;
        const y = 34 + Math.floor(i / 4) * 34;
        return (
          <g key={i}>
            <rect x={x} y={y} width="52" height="26" rx="8" fill={K.white} />
            <Label x={x + 10} y={y + 17} text={`${i + 1}`} size={9} color={K.soft} anchor="start" />
            <rect x={x + 21} y={y + 10} width="24" height="6" rx="3" fill={i === 4 ? W.main : K.greyD} />
          </g>
        );
      })}
    </g>
  );
  if (v === "paper")
    return (
      <g>
        <g transform="rotate(-4 120 90)">
          <rect x="40" y="26" width="150" height="120" rx="6" fill="#fffdf6" />
          {tiles.slice(0, 12).map((i) => (
            <g key={i}>
              <Label x={52 + (i % 2) * 70} y={46 + Math.floor(i / 2) * 17} text={`${i + 1}.`} size={9} color={K.soft} anchor="start" />
              <rect x={66 + (i % 2) * 70} y={40 + Math.floor(i / 2) * 17} width={30 + ((i * 7) % 16)} height="5" rx="2.5" fill={K.soft} opacity="0.55" />
            </g>
          ))}
        </g>
        <g className="ca-float">
          <Ico name="phone" x={250} y={70} s={1.2} />
          <Cross x={268} y={98} s={11} />
        </g>
        <Pill x={252} y={146} text={a ?? "paper, offline"} fill={K.mint} />
      </g>
    );
  return (
    <g>
      {grid}
      {v === "tiles" && <Pill x={160} y={150} text={a ?? "12 or 24 words"} fill={K.ink} color={K.white} />}
      {v === "secret" && (
        <g className="ca-float">
          <circle cx="160" cy="146" r="22" fill={K.butter} />
          <Ico name="lock" x={160} y={146} s={0.8} />
          <Pill x={236} y={150} text={a ?? "full control"} />
        </g>
      )}
      {v === "never" && (
        <g>
          <rect x="40" y="24" width="240" height="108" rx="12" fill={K.ink} opacity="0.18" />
          <g className="ca-pulse">
            <Cross x={160} y={78} s={30} />
          </g>
          <Pill x={160} y={154} text={a ?? "never share or type it in"} fill={K.pinkS} />
        </g>
      )}
    </g>
  );
};

/* ---------- network of nodes: v = nodes | nobank | down | validators | agree ---------- */
const NODES: [number, number][] = [
  [70, 50],
  [140, 34],
  [214, 46],
  [262, 96],
  [214, 140],
  [140, 146],
  [72, 118],
  [150, 92],
];
const LINKS = [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0], [0, 7], [1, 7], [2, 7], [3, 7], [4, 7], [5, 7], [6, 7],
];
const Network: Scene = ({ v = "nodes", a }) => {
  const off = v === "down" ? 2 : -1;
  const shift = v === "nobank" ? 40 : 0;
  return (
    <g>
      <g transform={`translate(${shift} 0)`}>
        {LINKS.map(([i, j], k) => (
          <line key={k} x1={NODES[i][0]} y1={NODES[i][1]} x2={NODES[j][0]} y2={NODES[j][1]} stroke={i === off || j === off ? K.greyD : W.main} strokeWidth="3" strokeDasharray={i === off || j === off ? "4 5" : undefined} opacity={i === off || j === off ? 1 : 0.6} />
        ))}
        {NODES.map(([x, y], i) => (
          <g key={i} className={i % 3 === 0 ? "ca-pulse" : undefined}>
            <rect x={x - 17} y={y - 13} width="34" height="26" rx="7" fill={i === off ? K.grey : K.white} />
            <rect x={x - 11} y={y - 7} width="22" height="12" rx="3" fill={i === off ? K.greyD : v === "validators" ? K.mint : W.main} />
            {v === "validators" && i !== off && <path d={`M${x - 5} ${y - 1} l3 3 l6 -6`} stroke={K.ink} strokeWidth="2" fill="none" strokeLinecap="round" />}
            {i === off && <Cross x={x + 14} y={y - 12} s={8} />}
          </g>
        ))}
      </g>
      {v === "nobank" && (
        <g>
          <circle cx="44" cy="90" r="30" fill={K.white} />
          <Ico name="bank" x={44} y={90} s={0.95} />
          <path d="M22 68 L66 112" stroke={K.pink} strokeWidth="5" strokeLinecap="round" />
        </g>
      )}
      {v === "agree" && <Pill x={160} y={92} text="same record" fill={K.mint} />}
      {a && <Pill x={160} y={168} text={a} />}
    </g>
  );
};

/* ---------- chain of blocks: v = link | broken | book | public ---------- */
const Chain: Scene = ({ v = "link", a }) => {
  const xs = [40, 118, 196];
  return (
    <g>
      {xs.map((x, i) => (
        <g key={i} className={`ca-float ${i === 1 ? "ca-d1" : i === 2 ? "ca-d2" : ""}`}>
          <Block x={x} y={52} w={66} h={66} fill={v === "broken" && i === 0 ? K.pinkS : K.white} edge={W.deep}>
            <rect x={x + 10} y="62" width="46" height="8" rx="4" fill={W.main} />
            {[0, 1, 2].map((r) => (
              <rect key={r} x={x + 10} y={78 + r * 11} width={r === 2 ? 28 : 46} height="6" rx="3" fill={K.greyD} />
            ))}
            {v === "public" && <Ico name="eye" x={x + 33} y={36} s={0.6} />}
          </Block>
        </g>
      ))}
      {[106, 184].map((x, i) =>
        v === "broken" && i === 0 ? (
          <g key={x}>
            <path d={`M${x} 82 h4 M${x + 8} 82 h4`} stroke={K.pink} strokeWidth="5" strokeLinecap="round" />
            <Cross x={x + 6} y={60} s={9} />
          </g>
        ) : (
          <g key={x}>
            <rect x={x} y="78" width="12" height="9" rx="4.5" fill="none" stroke={K.ink} strokeWidth="3.5" />
          </g>
        ),
      )}
      <Arrow x1={270} y1={86} x2={296} y2={86} color={K.greyD} w={4} dash="2 7" />
      {a && <Pill x={160} y={154} text={a} fill={v === "broken" ? K.pinkS : K.white} />}
    </g>
  );
};

/* ---------- send A -> B: v = ok | wrong | test | fee | paste | network ---------- */
const Send: Scene = ({ v = "ok", a = "you", b = "friend", c }) => {
  const end = v === "wrong" ? <Cross x={262} y={58} s={13} /> : <Tick x={262} y={58} s={13} />;
  return (
    <g>
      <g className="ca-float">
        <circle cx="62" cy="86" r="36" fill={K.white} />
        <WalletShape x={62} y={88} s={0.46} />
        <Pill x={62} y={142} text={a} />
      </g>
      <g className="ca-float ca-d1">
        <circle cx="258" cy="86" r="36" fill={K.white} />
        <WalletShape x={258} y={88} s={0.46} fill={v === "wrong" ? K.greyD : W.main} />
        <Pill x={258} y={142} text={b} fill={v === "wrong" ? K.pinkS : K.white} />
      </g>
      <Arrow x1={106} y1={86} x2={212} y2={86} color={W.deep} w={5} dash={v === "test" ? "3 9" : undefined} />
      <g className="ca-slide">
        <Coin x={150} y={66} r={v === "test" ? 9 : 14} fill={K.purple} edge={K.deep} glyph="sol" ink={K.white} />
      </g>
      {(v === "fee" || c) && <Pill x={160} y={116} text={c ?? "+ tiny fee"} fill={K.butter} size={11} />}
      {v === "network" && <Pill x={160} y={30} text="same network both sides" fill={K.mint} size={11} />}
      {v === "paste" && <Pill x={160} y={30} text="check first + last characters" size={11} />}
      {v !== "fee" && v !== "network" && v !== "paste" && end}
    </g>
  );
};

/* ---------- buyers vs sellers balance: v = buyers | sellers | even ---------- */
const Scale: Scene = ({ v = "even", a = "buyers", b = "sellers" }) => {
  const tilt = v === "buyers" ? -10 : v === "sellers" ? 10 : 0; // the heavier pan drops
  return (
    <g>
      <Shadow x={160} y={156} w={110} />
      <path d="M146 154 L160 70 L174 154 Z" fill={K.ink} />
      <g transform={`rotate(${tilt} 160 70)`}>
        <rect x="58" y="66" width="204" height="8" rx="4" fill={K.ink} />
        <line x1="74" y1="70" x2="74" y2="96" stroke={K.ink} strokeWidth="2.5" />
        <line x1="246" y1="70" x2="246" y2="96" stroke={K.ink} strokeWidth="2.5" />
        <path d="M44 96 H104 Q100 116 74 116 Q48 116 44 96 Z" fill={K.mint} />
        <path d="M216 96 H276 Q272 116 246 116 Q220 116 216 96 Z" fill={K.pink} />
        <g transform={`rotate(${-tilt} 74 96)`}>
          <Person x={62} y={66} s={0.55} fill={K.mintD} />
          <Person x={86} y={66} s={0.55} fill={K.mintD} skin="#c98f6b" />
          {v === "buyers" && <Person x={74} y={60} s={0.55} fill={K.mintD} skin="#8d5a3b" />}
        </g>
        <g transform={`rotate(${-tilt} 246 96)`}>
          <Person x={234} y={66} s={0.55} fill={K.pinkD} skin="#c98f6b" />
          <Person x={258} y={66} s={0.55} fill={K.pinkD} />
          {v === "sellers" && <Person x={246} y={60} s={0.55} fill={K.pinkD} skin="#8d5a3b" />}
        </g>
      </g>
      <Pill x={74} y={150} text={a} fill={K.mintS} />
      <Pill x={246} y={150} text={b} fill={K.pinkS} />
      {v !== "even" && (
        <g className="ca-float">
          <Arrow x1={160} y1={52} x2={160} y2={v === "buyers" ? 14 : 50} color={v === "buyers" ? K.mintD : K.pinkD} w={5} />
          {v === "sellers" && <Arrow x1={160} y1={14} x2={160} y2={50} color={K.pinkD} w={5} />}
        </g>
      )}
      {v === "even" && <Pill x={160} y={40} text="price = last deal" fill={K.butter} size={11} />}
    </g>
  );
};

/* ---------- candles: v = anatomy | body | wicks | range | doji | hammer | engulf | build | one ---------- */
const Candles: Scene = ({ v = "anatomy" }) => {
  if (v === "anatomy" || v === "body" || v === "wicks" || v === "range" || v === "one")
    return (
      <Panel>
        <Candle x={110} o={124} c={64} h={34} l={150} w={40} />
        <Candle x={210} o={66} c={122} h={40} l={146} w={40} />
        {(v === "anatomy" || v === "body") && (
          <g>
            <Pill x={56} y={64} text="close" size={10} />
            <Pill x={56} y={124} text="open" size={10} />
            <Pill x={262} y={66} text="open" size={10} />
            <Pill x={262} y={122} text="close" size={10} />
          </g>
        )}
        {(v === "anatomy" || v === "wicks") && (
          <g>
            <Pill x={150} y={34} text="high" size={10} fill={K.butterS} />
            <Pill x={150} y={150} text="low" size={10} fill={K.butterS} />
          </g>
        )}
        {v === "range" && (
          <g>
            <path d="M146 34 V150" stroke={K.purple} strokeWidth="3" strokeDasharray="4 4" />
            <Pill x={150} y={92} text="range" fill={K.purple} color={K.white} size={11} />
          </g>
        )}
      </Panel>
    );
  if (v === "doji")
    return (
      <Panel>
        <Candle x={160} o={92} c={94} h={40} l={146} w={46} />
        <Pill x={236} y={93} text="open ≈ close" size={11} />
      </Panel>
    );
  if (v === "hammer")
    return (
      <Panel>
        <Candle x={160} o={58} c={48} h={42} l={150} w={40} />
        <path d="M194 62 V150" stroke={K.purple} strokeWidth="3" strokeDasharray="4 4" />
        <Pill x={240} y={110} text="long lower tail" size={10} />
      </Panel>
    );
  if (v === "engulf")
    return (
      <Panel>
        <Candle x={130} o={70} c={110} h={60} l={120} w={30} />
        <Candle x={184} o={124} c={50} h={40} l={132} w={46} />
        <Pill x={252} y={60} text="covers it" size={10} fill={K.mintS} />
      </Panel>
    );
  // build: small candles make a big one
  return (
    <Panel>
      {[[64, 120, 104, 96, 128], [88, 104, 90, 80, 110], [112, 90, 100, 84, 106], [136, 100, 74, 62, 104], [160, 74, 82, 66, 90], [184, 82, 60, 50, 88]].map(([x, o, c, h, l], i) => (
        <Candle key={i} x={x} o={o} c={c} h={h} l={l} w={14} />
      ))}
      <Arrow x1={204} y1={92} x2={228} y2={92} color={K.ink} w={4} />
      <Candle x={262} o={120} c={60} h={50} l={128} w={34} />
    </Panel>
  );
};

/* ---------- trend lines: v = up | down | side | swing | zoom | avg | crack | zigzag ---------- */
const TRENDS: Record<string, [number, number][]> = {
  up: [[34, 140], [70, 110], [94, 124], [134, 84], [160, 100], [204, 58], [230, 72], [282, 34]],
  down: [[34, 36], [74, 72], [100, 58], [140, 100], [166, 86], [206, 126], [232, 112], [282, 148]],
  side: [[34, 100], [64, 52], [98, 120], [134, 54], [168, 122], [204, 52], [238, 120], [282, 70]],
  crack: [[34, 140], [70, 108], [94, 120], [134, 78], [160, 94], [204, 54], [236, 112], [282, 132]],
  zigzag: [[34, 120], [60, 60], [86, 132], [112, 44], [140, 128], [170, 70], [200, 140], [232, 40], [282, 110]],
};
const Trend: Scene = ({ v = "up", a }) => {
  if (v === "zoom")
    return (
      <Panel>
        <Line pts={TRENDS.up} color={W.deep} />
        <rect x="190" y="40" width="70" height="50" rx="8" fill="none" stroke={K.purple} strokeWidth="3" strokeDasharray="5 4" />
        <g transform="translate(212 120)">
          <circle cx="0" cy="0" r="18" fill="none" stroke={K.ink} strokeWidth="5" />
          <line x1="12" y1="12" x2="26" y2="26" stroke={K.ink} strokeWidth="6" strokeLinecap="round" />
        </g>
        <Pill x={84} y={44} text={a ?? "name the timeframe"} size={10} />
      </Panel>
    );
  if (v === "avg")
    return (
      <Panel>
        <Line pts={TRENDS.zigzag.map(([x, y]) => [x, y * 0.7 + 20])} color={K.greyD} w={3} />
        <Line pts={[[34, 116], [90, 100], [150, 86], [210, 76], [282, 60]]} color={K.purple} w={5} />
        <Pill x={84} y={150} text={a ?? "average: smoother, later"} size={10} fill={K.lilacS} />
      </Panel>
    );
  const pts = TRENDS[v] ?? TRENDS.up;
  return (
    <Panel>
      {v === "side" && (
        <g>
          <rect x="30" y="44" width="260" height="14" rx="7" fill={K.pinkS} />
          <rect x="30" y="114" width="260" height="14" rx="7" fill={K.mintS} />
        </g>
      )}
      <Line pts={pts} color={W.deep} />
      {(v === "up" || v === "down" || v === "swing" || v === "crack") &&
        pts.map(([x, y], i) =>
          i > 0 && i < pts.length - 1 ? <circle key={i} cx={x} cy={y} r="5.5" fill={i % 2 ? K.white : K.white} stroke={i % 2 ? K.mintD : K.pinkD} strokeWidth="3" /> : null,
        )}
      {v === "up" && <Pill x={82} y={44} text="higher highs + lows" size={10} fill={K.mintS} />}
      {v === "down" && <Pill x={232} y={44} text="lower highs + lows" size={10} fill={K.pinkS} />}
      {v === "crack" && <Cross x={236} y={136} s={10} />}
      {a && <Pill x={100} y={150} text={a} size={10} />}
    </Panel>
  );
};

/* ---------- support / resistance bands: v = levels | touches | flip | breakout | fakeout | bollinger | squeeze ---------- */
const Bands: Scene = ({ v = "levels", a }) => {
  if (v === "bollinger" || v === "squeeze") {
    const mid: [number, number][] = [[34, 96], [80, 88], [130, 94], [180, 84], [230, 90], [282, 82]];
    const w = (i: number) => (v === "squeeze" ? (i < 3 ? 34 : 12) : 30 + (i % 2) * 8);
    return (
      <Panel>
        <path d={`M${mid.map(([x, y], i) => `${x},${y - w(i)}`).join(" L")} L${[...mid].reverse().map(([x, y], i) => `${x},${y + w(mid.length - 1 - i)}`).join(" L")} Z`} fill={K.lilacS} />
        <Line pts={mid.map(([x, y], i) => [x, y - w(i)])} color={K.purple} w={3} />
        <Line pts={mid.map(([x, y], i) => [x, y + w(i)])} color={K.purple} w={3} />
        <Line pts={mid} color={K.purple} w={2} dash="5 5" />
        <Line pts={[[34, 110], [60, 72], [90, 112], [124, 70], [160, 106], [200, 80], [236, 98], [282, 84]]} color={K.ink} w={3} />
        {v === "squeeze" && <Pill x={240} y={140} text="quiet spell" size={10} />}
        {a && <Pill x={110} y={150} text={a} size={10} />}
      </Panel>
    );
  }
  const res = 52;
  const sup = 124;
  const path: [number, number][] =
    v === "breakout"
      ? [[34, 110], [70, 58], [106, 118], [150, 60], [190, 116], [236, 50], [282, 26]]
      : v === "fakeout"
        ? [[34, 110], [70, 58], [106, 118], [150, 60], [190, 116], [226, 36], [250, 80], [282, 104]]
        : v === "flip"
          ? [[34, 120], [70, 60], [110, 110], [150, 40], [190, 56], [230, 34], [282, 30]]
          : [[34, 110], [70, 58], [106, 118], [150, 60], [190, 116], [236, 58], [282, 100]];
  return (
    <Panel>
      <rect x="30" y={res - 7} width="260" height="14" rx="7" fill={K.pinkS} />
      <rect x="30" y={sup - 7} width="260" height="14" rx="7" fill={K.mintS} />
      <Line pts={path} color={W.deep} />
      {v !== "flip" && <Pill x={70} y={res + 26} text="resistance" size={10} fill={K.pinkS} />}
      <Pill x={70} y={sup + 24} text="support" size={10} fill={K.mintS} />
      {v === "touches" &&
        [[70, 58], [150, 60], [236, 58]].map(([x, y], i) => (
          <g key={i} className="ca-pulse">
            <circle cx={x} cy={y - 8} r="9" fill={K.pink} />
            <Label x={x} y={y - 4} text={`${i + 1}`} size={11} color={K.white} />
          </g>
        ))}
      {v === "breakout" && <Tick x={262} y={44} s={10} />}
      {v === "fakeout" && <Cross x={226} y={22} s={10} />}
      {v === "flip" && <Pill x={240} y={res + 26} text="old ceiling, new floor" size={10} fill={K.mintS} />}
      {a && <Pill x={180} y={150} text={a} size={10} />}
    </Panel>
  );
};

/* ---------- volume bars: v = bars | spike | crowd | busy ---------- */
const Volume: Scene = ({ v = "bars", a }) => {
  const hs = v === "spike" ? [14, 18, 12, 16, 20, 70, 24, 16, 14] : v === "crowd" ? [16, 20, 24, 40, 58, 66, 44, 30, 24] : [26, 18, 34, 22, 48, 30, 20, 40, 28];
  return (
    <Panel>
      {v !== "busy" && <Line pts={v === "crowd" ? [[40, 96], [80, 92], [120, 84], [150, 70], [180, 50], [210, 40], [240, 44], [282, 40]] : [[40, 80], [80, 74], [120, 86], [150, 70], [180, 78], [210, 60], [240, 72], [282, 66]]} color={W.deep} w={3} />}
      {hs.map((h, i) => (
        <rect key={i} x={46 + i * 28} y={156 - h} width="18" height={h} rx="4" fill={i === 5 && v === "spike" ? K.purple : W.main} opacity={i === 5 && v === "spike" ? 1 : 0.75} className="ca-grow" style={{ transformOrigin: `${55 + i * 28}px 156px`, animationDelay: `${i * 60}ms` }} />
      ))}
      {v === "spike" && <Pill x={150} y={46} text="sudden spike: warning" size={10} fill={K.pinkS} />}
      {v === "busy" && <Pill x={160} y={52} text="busy ≠ up or down" size={11} />}
      {a && <Pill x={100} y={40} text={a} size={10} />}
    </Panel>
  );
};

/* ---------- gauge: v = low | mid | high | rsi ---------- */
const Gauge: Scene = ({ v = "mid", a, b }) => {
  const ang = v === "low" ? -60 : v === "high" ? 60 : v === "rsihigh" ? 72 : v === "rsi" ? 50 : 0;
  return (
    <g>
      <Shadow x={160} y={156} w={170} />
      <path d="M70 130 A90 90 0 0 1 250 130" fill="none" stroke={K.grey} strokeWidth="26" strokeLinecap="round" />
      <path d="M70 130 A90 90 0 0 1 115 52" fill="none" stroke={v === "rsi" ? K.mint : K.mint} strokeWidth="26" strokeLinecap="round" />
      <path d="M205 52 A90 90 0 0 1 250 130" fill="none" stroke={K.pink} strokeWidth="26" strokeLinecap="round" />
      <g style={{ transform: `rotate(${ang}deg)`, transformOrigin: "160px 130px" }} className="ca-needle">
        <path d="M156 130 L160 54 L164 130 Z" fill={K.ink} />
      </g>
      <circle cx="160" cy="130" r="12" fill={K.ink} />
      {v === "rsi" || v === "rsihigh" ? (
        <g>
          <Label x={80} y={162} text="30" size={12} />
          <Label x={240} y={162} text="70" size={12} />
          <Pill x={160} y={22} text={a ?? "momentum gauge"} />
        </g>
      ) : (
        <g>
          <Label x={70} y={162} text={a ?? "low"} size={12} />
          <Label x={250} y={162} text={b ?? "high"} size={12} />
        </g>
      )}
    </g>
  );
};

/* ---------- pie: v = split | together | dominance | one ---------- */
const Pie: Scene = ({ v = "split", a, b }) => {
  const seg = (a0: number, a1: number, fill: string, r = 56, cx = 120, cy = 92) => {
    const p = (a: number) => `${cx + r * Math.cos((a - 90) * (Math.PI / 180))},${cy + r * Math.sin((a - 90) * (Math.PI / 180))}`;
    return <path d={`M${cx},${cy} L${p(a0)} A${r},${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${p(a1)} Z`} fill={fill} stroke={K.white} strokeWidth="4" />;
  };
  if (v === "dominance")
    return (
      <g>
        <Shadow x={120} y={160} w={110} />
        {seg(0, 180, K.butter)}
        {seg(180, 300, W.main)}
        {seg(300, 360, K.mint)}
        <Pill x={240} y={66} text={a ?? "Bitcoin's share"} fill={K.butter} />
        <Pill x={240} y={110} text={b ?? "everything else"} />
        <Example x={240} y={146} />
      </g>
    );
  if (v === "together")
    return (
      <g>
        {[70, 160, 250].map((x, i) => (
          <g key={x} className={`ca-float ${i ? `ca-d${i}` : ""}`}>
            <circle cx={x} cy="70" r="30" fill={K.white} />
            <Ico name={i === 0 ? "coin" : i === 1 ? "token" : "sol"} x={x} y={70} s={0.95} />
            <Arrow x1={x} y1={110} x2={x} y2={150} color={K.pinkD} w={5} />
          </g>
        ))}
        <Pill x={160} y={22} text={a ?? "often move together"} fill={K.pinkS} />
      </g>
    );
  return (
    <g>
      <Shadow x={120} y={160} w={110} />
      {v === "one" ? seg(0, 359.9, K.pink) : (
        <g>
          {seg(0, 90, K.mint)}
          {seg(90, 170, W.main)}
          {seg(170, 260, K.butter)}
          {seg(260, 360, K.lilac)}
        </g>
      )}
      <Pill x={240} y={80} text={a ?? (v === "one" ? "all in one basket" : "spread out")} fill={v === "one" ? K.pinkS : K.mintS} />
      {b && <Pill x={240} y={120} text={b} />}
    </g>
  );
};

/* ---------- stop line: v = stop | slippage | exit ---------- */
const Stop: Scene = ({ v = "stop", a }) => (
  <Panel>
    <Line pts={v === "slippage" ? [[34, 60], [80, 52], [120, 70], [160, 64], [190, 82], [206, 140]] : [[34, 60], [80, 52], [120, 70], [160, 64], [200, 86], [240, 108]]} color={W.deep} />
    <line x1="30" y1="112" x2="290" y2="112" stroke={K.pink} strokeWidth="4" strokeDasharray="10 7" />
    <Pill x={74} y={132} text="stop level" fill={K.pinkS} size={10} />
    <Pill x={74} y={36} text="entry" fill={K.mintS} size={10} />
    {v === "slippage" ? <Pill x={240} y={142} text="jumped past it" size={10} fill={K.butter} /> : (
      <g className="ca-pulse">
        <path d={`M${240 - 13} 99 l9 -9 h8 l9 9 v8 l-9 9 h-8 l-9 -9 z`} transform="translate(0 6)" fill={K.pink} />
        <Label x={240} y={116} text="exit" size={9} color={K.white} />
      </g>
    )}
    {a && <Pill x={180} y={150} text={a} size={10} />}
  </Panel>
);

/* ---------- scams: v = hook | dm | giveaway | warning | rug | pressure | sign | fakeapp | nobot ---------- */
const Scam: Scene = ({ v = "warning", a, b }) => {
  if (v === "hook")
    return (
      <g>
        <line x1="160" y1="0" x2="160" y2="60" stroke={K.ink} strokeWidth="3" />
        <g className="ca-swing" style={{ transformOrigin: "160px 0px" }}>
          <path d="M160 60 V104 a18 18 0 0 1 -36 0" fill="none" stroke={K.soft} strokeWidth="6" strokeLinecap="round" />
          <path d="M124 104 l-6 -10 l12 2 z" fill={K.soft} />
          <rect x="120" y="58" width="80" height="34" rx="8" fill={K.white} />
          <Label x={160} y={80} text={a ?? "w4llet.app"} size={12} color={K.pinkD} />
        </g>
        <Pill x={160} y={150} text={b ?? "look-alike link"} fill={K.pinkS} />
      </g>
    );
  if (v === "dm" || v === "giveaway" || v === "pressure" || v === "nobot")
    return (
      <g>
        <g className="ca-float">
          <rect x="40" y="30" width="200" height="74" rx="18" fill={K.white} />
          <path d="M70 104 l-6 18 l22 -18 z" fill={K.white} />
          <circle cx="66" cy="54" r="12" fill={K.greyD} />
          <Label x={86} y={58} text={v === "dm" ? "Support (DM)" : v === "nobot" ? "AI Bot" : "Promo"} size={11} color={K.soft} anchor="start" />
          <Label x={56} y={86} text={a ?? (v === "giveaway" ? "Send 1, get 2 back!" : v === "pressure" ? "Buy NOW, last chance!" : v === "nobot" ? "Guaranteed daily profit" : "Share your seed to fix it")} size={13} anchor="start" />
        </g>
        <g className="ca-pulse">
          <Ico name="warn" x={266} y={70} s={1.3} />
        </g>
        <Pill x={160} y={150} text={b ?? "scam"} fill={K.pink} color={K.white} />
      </g>
    );
  if (v === "rug")
    return (
      <g>
        <g className="ca-slide-r">
          <path d="M40 120 H200 l20 16 H60 Z" fill={K.pink} />
          <path d="M40 120 H200 l20 16 H60 Z" fill="none" stroke={K.pinkD} strokeWidth="2.5" />
          <path d="M70 126 h100" stroke={K.butter} strokeWidth="3" strokeDasharray="6 6" />
        </g>
        <g transform="rotate(-18 120 90)">
          <Coin x={110} y={92} r={22} fill={K.mint} edge={K.mintD} glyph="T" />
        </g>
        <Person x={262} y={98} s={0.9} fill={K.ink} />
        <Arrow x1={244} y1={128} x2={286} y2={128} color={K.ink} w={4} />
        <Pill x={150} y={30} text={a ?? "creators pull the money"} fill={K.pinkS} />
      </g>
    );
  if (v === "sign")
    return (
      <g>
        <g className="ca-float">
          <rect x="70" y="24" width="180" height="120" rx="16" fill={K.white} />
          <Label x={160} y={50} text={a ?? "Approve request"} size={13} />
          <rect x="88" y="62" width="144" height="8" rx="4" fill={K.greyD} />
          <rect x="88" y="78" width="110" height="8" rx="4" fill={K.pinkS} />
          <rect x="88" y="104" width="66" height="26" rx="13" fill={K.ink} />
          <Label x={121} y={121} text="Reject" size={11} color={K.white} />
          <rect x="164" y="104" width="68" height="26" rx="13" fill={K.grey} />
          <Label x={198} y={121} text="Approve" size={11} color={K.soft} />
        </g>
        <Pill x={160} y={162} text={b ?? "read before you sign"} fill={K.butter} />
      </g>
    );
  if (v === "fakeapp")
    return (
      <g>
        {[100, 220].map((x, i) => (
          <g key={x} className={`ca-float ${i ? "ca-d1" : ""}`}>
            <rect x={x - 38} y="36" width="76" height="76" rx="20" fill={i ? K.lilac : W.main} />
            <WalletShape x={x} y={78} s={0.4} fill={K.white} />
            {i ? <Cross x={x + 36} y={40} s={12} /> : <Tick x={x + 36} y={40} s={12} />}
            <Pill x={x} y={136} text={i ? a ?? "copy" : "real"} fill={i ? K.pinkS : K.mintS} />
          </g>
        ))}
        <Pill x={160} y={166} text={b ?? "same name, different app"} size={10} />
      </g>
    );
  // warning
  return (
    <g>
      <Shadow x={160} y={150} w={120} />
      <g className="ca-pulse">
        <Ico name="warn" x={160} y={90} s={2.6} />
      </g>
      {a && <Pill x={160} y={22} text={a} fill={K.pinkS} />}
    </g>
  );
};

/* ---------- calendar / clock: v = dca | clock | week | wait ---------- */
const Calendar: Scene = ({ v = "dca", a }) => (
  <g>
    <g className="ca-float">
      <rect x="44" y="30" width="150" height="124" rx="16" fill={K.white} />
      <rect x="44" y="30" width="150" height="30" rx="16" fill={W.main} />
      <rect x="44" y="46" width="150" height="14" fill={W.main} />
      {Array.from({ length: 12 }, (_, i) => (
        <g key={i}>
          <rect x={56 + (i % 4) * 34} y={70 + Math.floor(i / 4) * 26} width="26" height="18" rx="5" fill={v === "dca" && i % 4 === 1 ? K.mint : K.grey} />
          {v === "dca" && i % 4 === 1 && <Coin x={69 + (i % 4) * 34} y={79 + Math.floor(i / 4) * 26} r={6} glyph="" />}
        </g>
      ))}
    </g>
    <g className="ca-float ca-d1">
      <circle cx="248" cy="92" r="40" fill={K.white} />
      <Ico name="clock" x={248} y={92} s={1.5} />
    </g>
    {a && <Pill x={160} y={170} text={a} />}
  </g>
);

/* ---------- magnifier: v = explorer | mint | holders | whale | check | research ---------- */
const Magnifier: Scene = ({ v = "explorer", a }) => (
  <g>
    <rect x="40" y="24" width="190" height="132" rx="16" fill={K.white} />
    {v === "holders" || v === "whale" ? (
      [80, 46, 24, 14, 10].map((w, i) => (
        <g key={i}>
          <circle cx="62" cy={46 + i * 24} r="7" fill={i === 0 ? K.purple : K.greyD} />
          <rect x="76" y={42 + i * 24} width={w * 1.6} height="9" rx="4.5" fill={i === 0 ? K.purple : W.main} opacity={i === 0 ? 1 : 0.6} />
        </g>
      ))
    ) : (
      [0, 1, 2, 3].map((i) => (
        <g key={i}>
          <rect x="56" y={40 + i * 28} width="58" height="9" rx="4.5" fill={i === 1 && v === "mint" ? K.purple : K.greyD} />
          <rect x="122" y={40 + i * 28} width="88" height="9" rx="4.5" fill={K.grey} />
          {v === "explorer" && i === 3 && <Tick x={200} y={44 + i * 28} s={8} />}
        </g>
      ))
    )}
    <g className="ca-float" transform="translate(220 104)">
      <circle cx="0" cy="0" r="34" fill="#ffffff" fillOpacity="0.5" stroke={K.ink} strokeWidth="8" />
      <line x1="24" y1="24" x2="50" y2="50" stroke={K.ink} strokeWidth="12" strokeLinecap="round" />
    </g>
    <Pill x={135} y={170} text={a ?? (v === "mint" ? "check the mint address" : v === "holders" ? "a few hold most" : v === "whale" ? "big wallets: info, not a signal" : "public record")} />
  </g>
);

/* ---------- checklist: a = item|item|item ---------- */
const Checklist: Scene = ({ a = "Plan|Check|Pause", v }) => {
  const items = split(a).slice(0, 4);
  return (
    <g>
      <Shadow x={160} y={164} w={170} />
      <rect x="62" y="16" width="196" height="146" rx="18" fill={K.white} />
      <rect x="128" y="8" width="64" height="18" rx="9" fill={W.main} />
      {items.map((t, i) => (
        <g key={i} className="ca-pop" style={{ animationDelay: `${i * 160}ms` }}>
          {v === "cross" && i === items.length - 1 ? <Cross x={88} y={48 + i * 32} s={11} /> : <Tick x={88} y={48 + i * 32} s={11} />}
          <Label x={108} y={53 + i * 32} text={t} size={13} anchor="start" />
        </g>
      ))}
    </g>
  );
};

/* ---------- bulb / question / myth / plan ---------- */
const Bulb: Scene = ({ v = "idea", a }) => {
  if (v === "myth")
    return (
      <g>
        <g className="ca-float">
          <rect x="54" y="40" width="170" height="66" rx="18" fill={K.white} />
          <path d="M90 106 l-6 18 l22 -18 z" fill={K.white} />
          <Label x={139} y={80} text={a ?? "It only goes up!"} size={14} />
        </g>
        <g className="ca-stamp" style={{ transformOrigin: "246px 112px" }}>
          <rect x="196" y="94" width="100" height="36" rx="10" fill="none" stroke={K.pink} strokeWidth="4" transform="rotate(-10 246 112)" />
          <Label x={246} y={120} text="MYTH" size={18} color={K.pink} />
        </g>
      </g>
    );
  return (
    <g>
      <Shadow x={160} y={160} w={90} />
      <g className="ca-glow">
        <circle cx="160" cy="76" r="50" fill={K.butter} opacity="0.35" />
      </g>
      {v === "question" ? (
        <g>
          <circle cx="160" cy="80" r="44" fill={K.white} />
          <Label x={160} y={104} text="?" size={64} color={K.purple} />
        </g>
      ) : (
        <g>
          <path d="M160 34 a38 38 0 0 1 22 69 v14 h-44 v-14 a38 38 0 0 1 22 -69 z" fill={K.butter} />
          <rect x="140" y="120" width="40" height="10" rx="5" fill={K.soft} />
          <rect x="146" y="133" width="28" height="9" rx="4.5" fill={K.soft} />
          <path d="M150 92 l10 -16 l10 16" fill="none" stroke={K.butterD} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      {a && <Pill x={160} y={22} text={a} />}
    </g>
  );
};

/* ---------- bank: v = bank | card | crossed | cex | middle ---------- */
const Bank: Scene = ({ v = "bank", a, b }) => (
  <g>
    <Shadow x={v === "middle" || v === "cex" ? 160 : 130} y={154} w={140} />
    <g transform={`translate(${v === "middle" || v === "cex" ? 160 : 130} 90) scale(2.6)`}>
      <Ico name="bank" x={0} y={0} />
    </g>
    {v === "crossed" && <path d="M78 36 L184 142" stroke={K.pink} strokeWidth="8" strokeLinecap="round" />}
    {v === "card" && (
      <g className="ca-float">
        <Ico name="card" x={240} y={60} s={1.3} />
        <Arrow x1={240} y1={86} x2={196} y2={110} color={W.deep} w={4} />
        <Pill x={240} y={140} text={a ?? "bank updates its records"} size={10} />
      </g>
    )}
    {(v === "middle" || v === "cex") && (
      <g>
        <Person x={46} y={94} s={0.9} fill={K.mintD} />
        <Person x={274} y={94} s={0.9} fill={K.purple} skin="#c98f6b" />
        <Arrow x1={76} y1={104} x2={108} y2={104} color={W.deep} w={4} />
        <Arrow x1={212} y1={104} x2={244} y2={104} color={W.deep} w={4} />
        <Pill x={160} y={22} text={a ?? "a company in the middle"} />
        {b && <Pill x={160} y={168} text={b} size={10} />}
      </g>
    )}
    {v === "bank" && a && <Pill x={240} y={90} text={a} />}
  </g>
);

/* ---------- smart contract: v = code | apps | bug | defi ---------- */
const Contract: Scene = ({ v = "code", a }) => {
  if (v === "apps")
    return (
      <g>
        <rect x="100" y="104" width="120" height="44" rx="12" fill={W.deep} />
        <Label x={160} y={131} text={a ?? "smart contracts"} size={12} color={K.white} />
        {["swap", "game", "jar", "image"].map((ic, i) => (
          <g key={ic} className={`ca-float ${i % 2 ? "ca-d1" : ""}`}>
            <circle cx={70 + i * 60} cy="56" r="26" fill={K.white} />
            <Ico name={ic} x={70 + i * 60} y={56} s={0.8} />
          </g>
        ))}
      </g>
    );
  return (
    <g>
      <g className="ca-float">
        <rect x="56" y="22" width="150" height="132" rx="16" fill={K.ink} />
        {[
          ["if", "both pay in"],
          ["then", "swap tokens"],
          ["else", "refund"],
        ].map(([k, t], i) => (
          <g key={i}>
            <Label x={72} y={56 + i * 30} text={k} size={13} color={K.mint} anchor="start" />
            <Label x={110} y={56 + i * 30} text={t} size={12} color={K.white} anchor="start" />
          </g>
        ))}
      </g>
      <g className={v === "bug" ? "ca-pulse" : "ca-spin"} style={{ transformOrigin: "244px 96px" }}>
        {v === "bug" ? <Ico name="warn" x={244} y={96} s={1.5} /> : <Ico name="gear" x={244} y={96} s={1.5} />}
      </g>
      {a && <Pill x={160} y={170} text={a} />}
    </g>
  );
};

/* ---------- speed: v = fast | tiny ---------- */
const Speed: Scene = ({ v = "fast", a }) => (
  <g>
    {[40, 70, 100].map((y, i) => (
      <line key={y} x1="40" y1={y + 20} x2={130 - i * 16} y2={y + 20} stroke={W.main} strokeWidth="6" strokeLinecap="round" opacity={0.5 - i * 0.12} className="ca-dash" />
    ))}
    <g className="ca-float">
      <circle cx="176" cy="88" r="52" fill={K.ink} />
      <SolGlyph x={176} y={88} s={2.1} fill={K.mint} />
    </g>
    {v === "tiny" ? <Pill x={262} y={60} text={a ?? "fee: a fraction of a cent"} fill={K.butter} size={10} /> : (
      <g>
        <Ico name="bolt" x={252} y={56} s={1.2} />
        {a && <Pill x={176} y={164} text={a} />}
      </g>
    )}
  </g>
);

/* ---------- formula tiles: a = left | b = middle | c = result | d = operator ---------- */
const Formula: Scene = ({ a = "price", b = "supply", c = "market cap", d = "×" }) => (
  <g>
    <g className="ca-pop">
      <Block x={18} y={60} w={84} h={50} fill={K.white} edge={K.greyD}>
        <Label x={60} y={91} text={a} size={a.length > 9 ? 11 : 14} />
      </Block>
    </g>
    <Label x={118} y={95} text={d} size={24} color={W.deep} />
    <g className="ca-pop" style={{ animationDelay: "120ms" }}>
      <Block x={134} y={60} w={84} h={50} fill={K.white} edge={K.greyD}>
        <Label x={176} y={91} text={b} size={b.length > 9 ? 11 : 14} />
      </Block>
    </g>
    <Label x={232} y={95} text="=" size={24} color={W.deep} />
    <g className="ca-pop" style={{ animationDelay: "240ms" }}>
      <Block x={246} y={52} w={62} h={66} fill={K.mint} edge={K.mintD} r={16}>
        <text x="277" y="82" textAnchor="middle" fontSize="11" fill={K.ink} {...FONT}>
          {c.split(" ").slice(0, Math.ceil(c.split(" ").length / 2)).join(" ")}
        </text>
        <text x="277" y="98" textAnchor="middle" fontSize="11" fill={K.ink} {...FONT}>
          {c.split(" ").slice(Math.ceil(c.split(" ").length / 2)).join(" ")}
        </text>
      </Block>
    </g>
  </g>
);

/* ---------- gas pump: v = gas | fee | total ---------- */
const Gas: Scene = ({ v = "gas", a }) => (
  <g>
    <Shadow x={130} y={156} w={110} />
    <rect x="86" y="34" width="80" height="116" rx="14" fill={W.main} />
    <rect x="98" y="48" width="56" height="34" rx="8" fill={K.white} />
    <path d="M166 60 h18 a8 8 0 0 1 8 8 v50 a8 8 0 0 0 16 0 v-40" fill="none" stroke={K.ink} strokeWidth="5" strokeLinecap="round" />
    <Coin x={126} y={66} r={11} fill={K.purple} edge={K.deep} glyph="sol" ink={K.white} />
    <Pill x={250} y={60} text={a ?? (v === "total" ? "check the total" : "network fee")} fill={K.butter} />
    {v === "total" && <Pill x={250} y={104} text="+ exchange fee" size={10} />}
  </g>
);

/* ---------- stake: v = stake | delegate | wait | rewards ---------- */
const Stake: Scene = ({ v = "stake", a }) => (
  <g>
    <Shadow x={110} y={156} w={130} />
    <rect x="50" y="40" width="120" height="110" rx="18" fill={K.ink} />
    <circle cx="110" cy="95" r="34" fill={K.soft} />
    <circle cx="110" cy="95" r="22" fill={K.ink} />
    {[0, 60, 120, 180, 240, 300].map((r) => (
      <rect key={r} x="107" y="64" width="6" height="12" rx="3" fill={K.mint} transform={`rotate(${r} 110 95)`} />
    ))}
    <g className="ca-float">
      <Coin x={110} y={95} r={14} fill={K.purple} edge={K.deep} glyph="sol" ink={K.white} />
    </g>
    {v === "delegate" ? (
      <g>
        <Arrow x1={260} y1={96} x2={186} y2={96} color={W.deep} />
        <circle cx="270" cy="96" r="24" fill={K.white} />
        <WalletShape x={270} y={98} s={0.32} />
        <Pill x={250} y={140} text={a ?? "still yours"} fill={K.mint} />
      </g>
    ) : v === "wait" ? (
      <g>
        <Ico name="clock" x={250} y={80} s={1.3} />
        <Pill x={250} y={130} text={a ?? "rewards vary; unstaking waits"} size={10} />
      </g>
    ) : (
      <g>
        <Ico name="shield" x={250} y={84} s={1.4} />
        <Pill x={250} y={134} text={a ?? "locked to secure the network"} size={10} />
      </g>
    )}
  </g>
);

/* ---------- split into small pieces: v = sats | supply | cap ---------- */
const Pieces: Scene = ({ v = "sats", a }) => (
  <g>
    <g className="ca-float">
      <Coin x={78} y={88} r={40} fill={K.butter} edge={K.butterD} glyph={v === "cap" ? "21M" : "1"} />
    </g>
    <Arrow x1={130} y1={88} x2={164} y2={88} color={W.deep} />
    {Array.from({ length: 48 }, (_, i) => (
      <circle key={i} cx={182 + (i % 8) * 14} cy={50 + Math.floor(i / 8) * 14} r="5" fill={i % 7 === 0 ? K.butterD : K.butter} className="ca-pop" style={{ animationDelay: `${i * 12}ms` }} />
    ))}
    <Pill x={160} y={160} text={a ?? (v === "sats" ? "tiny pieces add up" : "a fixed supply")} />
  </g>
);

/* ---------- mining ---------- */
const Mining: Scene = ({ a }) => (
  <g>
    {[60, 160, 260].map((x, i) => (
      <g key={x} className={`ca-float ${i ? `ca-d${i}` : ""}`}>
        <rect x={x - 34} y="70" width="68" height="46" rx="8" fill={K.ink} />
        <rect x={x - 26} y="78" width="52" height="28" rx="4" fill={i === 1 ? K.mint : K.soft} />
        <rect x={x - 8} y="116" width="16" height="10" fill={K.ink} />
        <rect x={x - 20} y="126" width="40" height="6" rx="3" fill={K.ink} />
      </g>
    ))}
    <g className="ca-pop">
      <rect x="140" y="20" width="40" height="40" rx="8" fill={K.butter} />
      <path d="M160 26 l14 7 v14 l-14 7 l-14 -7 v-14 z" fill={K.butterD} opacity="0.5" />
    </g>
    <Pill x={160} y={160} text={a ?? "racing to add the next block"} size={11} />
  </g>
);

/* ---------- swap: v = dex | pool | lp | slippage ---------- */
const Swap: Scene = ({ v = "dex", a, b }) => {
  if (v === "pool" || v === "lp")
    return (
      <g>
        <ellipse cx="160" cy="118" rx="110" ry="36" fill={K.skyS} />
        <ellipse cx="160" cy="112" rx="96" ry="26" fill="#bfe5ff" />
        <g className="ca-bob">
          <Coin x={124} y={100} r={20} fill={K.purple} edge={K.deep} glyph="sol" ink={K.white} />
          <Coin x={196} y={104} r={20} fill={K.mintS} edge={K.mintD} glyph="$" />
        </g>
        {v === "lp" ? (
          <g>
            <Person x={52} y={40} s={0.8} fill={K.mintD} />
            <Arrow x1={78} y1={58} x2={110} y2={78} color={W.deep} w={4} />
            <Pill x={240} y={36} text={a ?? "providers earn swap fees"} size={10} fill={K.mintS} />
          </g>
        ) : (
          <Pill x={160} y={34} text={a ?? "a pool of two tokens"} />
        )}
      </g>
    );
  if (v === "slippage")
    return (
      <g>
        <rect x="40" y="40" width="240" height="40" rx="12" fill={K.white} />
        <Label x={60} y={66} text="expected" size={12} anchor="start" color={K.soft} />
        <rect x="150" y="54" width="110" height="12" rx="6" fill={K.mint} />
        <rect x="40" y="92" width="240" height="40" rx="12" fill={K.white} />
        <Label x={60} y={118} text="got" size={12} anchor="start" color={K.soft} />
        <rect x="150" y="106" width="84" height="12" rx="6" fill={K.butter} />
        <path d="M234 100 v24" stroke={K.pink} strokeWidth="3" strokeDasharray="3 3" />
        <Pill x={160} y={158} text={a ?? "the gap is slippage"} size={11} />
      </g>
    );
  return (
    <g>
      <g className="ca-float">
        <Coin x={92} y={88} r={30} fill={K.purple} edge={K.deep} glyph="sol" ink={K.white} />
      </g>
      <g className="ca-spin-slow" style={{ transformOrigin: "160px 88px" }}>
        <path d="M134 74 a28 28 0 0 1 50 -4" fill="none" stroke={W.deep} strokeWidth="5" strokeLinecap="round" />
        <path d="M186 102 a28 28 0 0 1 -50 4" fill="none" stroke={W.deep} strokeWidth="5" strokeLinecap="round" />
      </g>
      <g className="ca-float ca-d1">
        <Coin x={228} y={88} r={30} fill={K.mintS} edge={K.mintD} glyph="$" />
      </g>
      <Pill x={160} y={150} text={a ?? "swap from your own wallet"} />
      {b && <Pill x={160} y={24} text={b} size={10} />}
    </g>
  );
};

/* ---------- shield: v = safe | rules ---------- */
const Shield: Scene = ({ a, b }) => (
  <g>
    <Shadow x={160} y={156} w={110} />
    <g className="ca-float">
      <Ico name="shield" x={160} y={86} s={3} />
    </g>
    {a && <Pill x={70} y={50} text={a} size={11} />}
    {b && <Pill x={252} y={120} text={b} size={11} />}
  </g>
);

/* ---------- AI agent: v = agent | limits | data ---------- */
const Robot: Scene = ({ v = "agent", a }) => (
  <g>
    <Shadow x={110} y={156} w={110} />
    <g className="ca-float">
      <Ico name="robot" x={110} y={92} s={2.6} />
    </g>
    {v === "limits" ? (
      <g>
        <rect x="190" y="50" width="100" height="70" rx="14" fill={K.white} />
        <WalletShape x={240} y={84} s={0.34} />
        <Pill x={240} y={136} text={a ?? "small wallet, set limits"} size={10} fill={K.mintS} />
      </g>
    ) : v === "data" ? (
      <g>
        <Ico name="chart" x={240} y={70} s={1.4} />
        <Arrow x1={210} y1={96} x2={170} y2={96} color={W.deep} w={4} />
        <Pill x={240} y={136} text={a ?? "only as good as its data"} size={10} />
      </g>
    ) : (
      <g>
        {["chart", "gear", "swap"].map((ic, i) => (
          <g key={ic}>
            <circle cx={236 + (i % 2) * 34} cy={46 + i * 40} r="18" fill={K.white} />
            <Ico name={ic} x={236 + (i % 2) * 34} y={46 + i * 40} s={0.6} />
          </g>
        ))}
        {a && <Pill x={160} y={168} text={a} />}
      </g>
    )}
  </g>
);

/* ---------- NFT: v = unique | own | fake | worth ---------- */
const Nft: Scene = ({ v = "unique", a }) => {
  const frame = (x: number, y: number, hue: string, i: number) => (
    <g>
      <rect x={x - 32} y={y - 32} width="64" height="64" rx="14" fill={K.white} />
      <rect x={x - 25} y={y - 25} width="50" height="50" rx="9" fill={hue} />
      <circle cx={x} cy={y - 2} r="12" fill={K.white} opacity="0.9" />
      <circle cx={x - 4} cy={y - 4} r="2" fill={K.ink} />
      <circle cx={x + 4} cy={y - 4} r="2" fill={K.ink} />
      {i === 0 && <path d={star(x + 18, y - 18, 6)} fill={K.butter} />}
    </g>
  );
  if (v === "unique")
    return (
      <g>
        <g className="ca-float">{frame(84, 84, K.pink, 0)}</g>
        <Pill x={84} y={142} text="one of a kind" fill={K.pinkS} size={10} />
        {[0, 1, 2, 3].map((i) => (
          <Coin key={i} x={196 + (i % 2) * 52} y={60 + Math.floor(i / 2) * 50} r={18} fill={K.purple} edge={K.deep} glyph="sol" ink={K.white} />
        ))}
        <Pill x={222} y={150} text="all the same" size={10} />
      </g>
    );
  if (v === "fake")
    return (
      <g>
        <g>{frame(100, 80, K.sky, 0)}</g>
        <Tick x={128} y={52} s={10} />
        <g>{frame(220, 80, K.sky, 1)}</g>
        <Cross x={248} y={52} s={10} />
        <Pill x={160} y={146} text={a ?? "check the verified creator"} size={11} />
      </g>
    );
  return (
    <g>
      <g className="ca-float">{frame(110, 84, K.mint, 0)}</g>
      {v === "own" ? (
        <g>
          <Pill x={230} y={64} text="you own the token" fill={K.mintS} size={10} />
          <Pill x={230} y={104} text="the picture lives elsewhere" size={10} />
        </g>
      ) : (
        <g>
          <Ico name="people" x={234} y={78} s={1.2} />
          <Pill x={234} y={124} text={a ?? "worth what someone pays"} size={10} />
        </g>
      )}
    </g>
  );
};

/* ---------- airdrop: v = drop | bait ---------- */
const Airdrop: Scene = ({ v = "drop", a }) => (
  <g>
    <g className="ca-bob">
      <path d="M110 40 a50 34 0 0 1 100 0 z" fill={v === "bait" ? K.pink : W.main} />
      <path d="M110 40 L148 96 M210 40 L172 96 M160 40 V96" stroke={K.ink} strokeWidth="2" />
      <rect x="140" y="94" width="40" height="34" rx="6" fill={K.butter} />
      <path d="M140 108 h40 M160 94 v34" stroke={K.butterD} strokeWidth="3" />
    </g>
    {v === "bait" && <Ico name="warn" x={246} y={100} s={1.2} />}
    <Pill x={160} y={160} text={a ?? (v === "bait" ? "unknown tokens: leave them" : "free tokens, sometimes real")} fill={v === "bait" ? K.pinkS : K.white} size={11} />
  </g>
);

/* ---------- memecoins: v = hype | zero ---------- */
const Meme: Scene = ({ v = "hype", a }) =>
  v === "zero" ? (
    <Panel>
      <Line pts={[[34, 120], [70, 100], [96, 40], [120, 60], [150, 110], [200, 136], [282, 146]]} color={K.pinkD} />
      <Pill x={220} y={100} text={a ?? "most fade to almost nothing"} size={10} fill={K.pinkS} />
    </Panel>
  ) : (
    <g>
      <g className="ca-float">
        <Coin x={110} y={92} r={40} fill={K.butter} edge={K.butterD} glyph="" />
        <circle cx="96" cy="84" r="5" fill={K.ink} />
        <circle cx="124" cy="84" r="5" fill={K.ink} />
        <path d="M94 100 q16 16 32 0" fill="none" stroke={K.ink} strokeWidth="4" strokeLinecap="round" />
      </g>
      <Ico name="megaphone" x={226} y={62} s={1.4} />
      <Ico name="rocket" x={244} y={124} s={1} />
      <Pill x={110} y={160} text={a ?? "attention drives the price"} size={11} />
    </g>
  );

/* ---------- feelings: v = fomo | panic | revenge | calm ---------- */
const Mood: Scene = ({ v = "calm", a }) => {
  const face = v === "calm" ? K.mint : v === "fomo" ? K.butter : K.pink;
  return (
    <g>
      <Shadow x={100} y={156} w={100} />
      <g className={v === "calm" ? "ca-float" : "ca-shake"}>
        <circle cx="100" cy="88" r="50" fill={face} />
        {v === "calm" ? (
          <g>
            <path d="M80 82 q6 -6 12 0 M108 82 q6 -6 12 0" fill="none" stroke={K.ink} strokeWidth="4" strokeLinecap="round" />
            <path d="M84 104 q16 12 32 0" fill="none" stroke={K.ink} strokeWidth="4" strokeLinecap="round" />
          </g>
        ) : (
          <g>
            <circle cx="84" cy="80" r="8" fill={K.white} />
            <circle cx="116" cy="80" r="8" fill={K.white} />
            <circle cx="84" cy="80" r="4" fill={K.ink} />
            <circle cx="116" cy="80" r="4" fill={K.ink} />
            <ellipse cx="100" cy="110" rx="12" ry={v === "panic" ? 10 : 6} fill={K.ink} />
          </g>
        )}
      </g>
      {v === "fomo" && <Ico name="rocket" x={236} y={70} s={1.3} />}
      {v === "panic" && <Arrow x1={236} y1={40} x2={236} y2={120} color={K.pinkD} w={7} />}
      {v === "revenge" && (
        <g>
          {[0, 1, 2].map((i) => (
            <Cross key={i} x={208 + i * 30} y={80} s={12} />
          ))}
        </g>
      )}
      {v === "calm" && <Ico name="clock" x={236} y={84} s={1.3} />}
      <Pill x={230} y={150} text={a ?? (v === "calm" ? "plan, then pause" : v.toUpperCase())} size={11} />
    </g>
  );
};

/* ---------- leverage: v = lever | wipe ---------- */
const Lever: Scene = ({ v = "lever", a }) => (
  <g>
    <path d="M150 140 L170 140 L160 116 Z" fill={K.ink} />
    <g transform="rotate(-12 160 116)">
      <rect x="40" y="110" width="240" height="10" rx="5" fill={W.deep} />
      <Coin x={60} y={96} r={14} />
      <g className="ca-float">
        {[0, 1, 2].map((i) => (
          <Coin key={i} x={262} y={96 - i * 18} r={14} fill={v === "wipe" ? K.grey : K.butter} edge={v === "wipe" ? K.greyD : K.butterD} glyph="" />
        ))}
      </g>
    </g>
    <Pill x={160} y={32} text={a ?? (v === "wipe" ? "a small fall can wipe it out" : "10x: both ways")} fill={v === "wipe" ? K.pinkS : K.butter} />
    <Shadow x={160} y={152} w={120} />
  </g>
);

/* ---------- journal: v = write | review ---------- */
const Journal: Scene = ({ v = "write", a }) => (
  <g>
    <Shadow x={150} y={160} w={170} />
    <g transform="translate(150 92) scale(2.6)">
      <Ico name="book" x={0} y={0} />
    </g>
    <g className="ca-float">{v === "review" ? <Ico name="eye" x={248} y={48} s={1.2} /> : <Ico name="pencil" x={240} y={52} s={1.4} />}</g>
    {a && <Pill x={150} y={22} text={a} />}
  </g>
);

/* ---------- big ship vs small boat (large vs small caps) ---------- */
const Ship: Scene = ({ a, b }) => (
  <g>
    <path d="M0 132 q20 -8 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 V180 H0 Z" fill={K.skyS} />
    <g className="ca-bob">
      <path d="M40 112 H180 L164 138 H56 Z" fill={K.ink} />
      <rect x="66" y="80" width="90" height="32" rx="6" fill={K.white} />
      <rect x="90" y="58" width="40" height="22" rx="5" fill={W.main} />
    </g>
    <g className="ca-bob ca-d1">
      <path d="M226 122 H282 L274 136 H234 Z" fill={K.pink} />
      <path d="M254 122 V88 L276 116 Z" fill={K.white} />
    </g>
    <Pill x={110} y={164} text={a ?? "large cap: hard to move"} size={10} />
    <Pill x={254} y={164} text={b ?? "small cap: jumps"} size={10} />
  </g>
);

/* ---------- order book / liquidity: v = deep | thin | spread ---------- */
const Book: Scene = ({ v = "deep", a }) => {
  const n = v === "thin" ? 2 : 6;
  return (
    <g>
      <rect x="40" y="20" width="240" height="140" rx="16" fill={K.white} />
      <line x1="160" y1="30" x2="160" y2="150" stroke={K.grey} strokeWidth="3" />
      {Array.from({ length: n }, (_, i) => (
        <g key={i}>
          <rect x={150 - (30 + ((i * 19) % 60))} y={34 + i * 19} width={30 + ((i * 19) % 60)} height="12" rx="6" fill={K.mint} opacity="0.85" />
          <rect x={170} y={34 + i * 19} width={30 + ((i * 23) % 60)} height="12" rx="6" fill={K.pink} opacity="0.85" />
        </g>
      ))}
      {v === "spread" && (
        <g>
          <path d="M150 28 V150 M170 28 V150" stroke={K.purple} strokeWidth="2" strokeDasharray="3 3" />
          <Pill x={160} y={156} text={a ?? "the spread"} fill={K.purple} color={K.white} size={10} />
        </g>
      )}
      <Label x={70} y={150} text="buy orders" size={10} color={K.mintD} anchor="start" />
      <Label x={250} y={150} text="sell orders" size={10} color={K.pinkD} anchor="end" />
      {v !== "spread" && <Pill x={160} y={170} text={a ?? (v === "thin" ? "thin: price jumps" : "liquid: many orders")} size={10} fill={v === "thin" ? K.pinkS : K.mintS} />}
    </g>
  );
};

/* ---------- MACD schematic: v = lines | bars ---------- */
const Macd: Scene = ({ v = "lines", a }) => (
  <Panel>
    <line x1="30" y1="104" x2="290" y2="104" stroke={K.greyD} strokeWidth="2" />
    {(v === "bars" || v === "both") &&
      [10, 18, 24, 16, 6, -6, -14, -20, -12, -4, 8, 16].map((h, i) => (
        <rect key={i} x={38 + i * 21} y={h > 0 ? 104 - h * 1.6 : 104} width="13" height={Math.abs(h) * 1.6} rx="3" fill={h > 0 ? K.mint : K.pink} />
      ))}
    <Line pts={[[34, 80], [80, 60], [126, 70], [172, 110], [218, 120], [282, 72]]} color={K.purple} w={4} />
    <Line pts={[[34, 90], [80, 72], [126, 70], [172, 96], [218, 114], [282, 88]]} color={K.butterD} w={3} dash="6 5" />
    <Pill x={90} y={150} text={a ?? "fast vs slow average"} size={10} />
  </Panel>
);

/* ---------- shop profit: v = profit | loss | percent | fees ---------- */
const Shop: Scene = ({ v = "profit", a = "buy", b = "sell", c }) => (
  <g>
    <g className="ca-float">
      <circle cx="70" cy="84" r="40" fill={K.white} />
      <Ico name="shop" x={70} y={84} s={1.4} />
    </g>
    <Block x={140} y={44} w={70} h={40} fill={K.white}>
      <Label x={175} y={70} text={a} size={13} />
    </Block>
    <Arrow x1={214} y1={64} x2={236} y2={64} color={W.deep} w={4} />
    <Block x={240} y={44} w={66} h={40} fill={v === "loss" ? K.pinkS : K.mintS} edge={v === "loss" ? K.pinkD : K.mintD}>
      <Label x={273} y={70} text={b} size={13} />
    </Block>
    <Pill x={224} y={124} text={c ?? (v === "loss" ? "sold for less: a loss" : v === "percent" ? "profit ÷ buy × 100" : v === "fees" ? "fees come off the top" : "sell − buy = profit")} fill={v === "loss" ? K.pinkS : K.butter} size={11} />
  </g>
);

/* ---------- risk vs reward / losses hard to undo: v = ratio | two | undo | size | streak ---------- */
const Risk: Scene = ({ v = "ratio", a, b }) => {
  if (v === "undo")
    return (
      <g>
        {[
          [70, 110, "start"],
          [160, 55, "−50%"],
          [250, 110, "+100% to get back"],
        ].map(([x, h, t], i) => (
          <g key={i}>
            <rect x={Number(x) - 26} y={150 - Number(h)} width="52" height={Number(h)} rx="8" fill={i === 1 ? K.pink : i === 2 ? K.mint : W.main} className="ca-grow" style={{ transformOrigin: `${x}px 150px` }} />
            <Pill x={Number(x)} y={164} text={String(t)} size={10} />
          </g>
        ))}
        <Example x={286} y={22} />
      </g>
    );
  if (v === "streak")
    return (
      <g>
        <Label x={40} y={46} text={a ?? "small losses"} size={12} anchor="start" />
        {Array.from({ length: 10 }, (_, i) => (
          <rect key={i} x={40 + i * 24} y="54" width="18" height={40 - i * 1.6} rx="4" fill={K.mint} />
        ))}
        <Label x={40} y={122} text={b ?? "big losses"} size={12} anchor="start" />
        {Array.from({ length: 10 }, (_, i) => (
          <rect key={i} x={40 + i * 24} y="130" width="18" height={Math.max(2, 40 * Math.pow(0.8, i))} rx="4" fill={K.pink} />
        ))}
        <Example x={270} y={22} />
      </g>
    );
  if (v === "size")
    return (
      <g>
        <rect x="40" y="70" width="240" height="40" rx="14" fill={K.white} />
        <rect x="40" y="70" width="34" height="40" rx="14" fill={K.pink} />
        <Pill x={58} y={132} text={a ?? "risk per idea"} size={10} fill={K.pinkS} />
        <Pill x={210} y={132} text={b ?? "the rest stays safe"} size={10} fill={K.mintS} />
        <Example x={270} y={36} />
      </g>
    );
  // ratio / two sides
  return (
    <g>
      <Shadow x={160} y={152} w={160} />
      <rect x="60" y="112" width="60" height={v === "ratio" ? 20 : 30} rx="8" fill={K.pink} transform={v === "ratio" ? "translate(0 10)" : undefined} />
      <rect x="200" y="52" width="60" height="90" rx="8" fill={K.mint} />
      <Pill x={90} y={96} text={a ?? "risk"} fill={K.pinkS} />
      <Pill x={230} y={34} text={b ?? "reward"} fill={K.mintS} />
      {v === "ratio" && <Pill x={160} y={164} text="1 : 3" fill={K.ink} color={K.white} />}
      {v === "two" && <Label x={160} y={110} text="↔" size={30} color={W.deep} />}
    </g>
  );
};

/* ---------- people, money forms (money is an agreement) ---------- */
const Agreement: Scene = ({ a }) => (
  <g>
    {["shell", "gold", "note", "phone"].map((ic, i) => (
      <g key={ic} className={`ca-float ${i % 2 ? "ca-d1" : ""}`}>
        <circle cx={52 + i * 72} cy="70" r="30" fill={K.white} />
        <Ico name={ic} x={52 + i * 72} y={70} s={1} />
      </g>
    ))}
    <path d="M40 116 q120 34 240 0" fill="none" stroke={W.main} strokeWidth="4" strokeDasharray="6 7" />
    <Pill x={160} y={140} text={a ?? "money = what people agree to accept"} fill={K.mint} size={11} />
  </g>
);

/* ---------- big check (mastery): a trophy with stars ---------- */
const Trophy: Scene = ({ a }) => (
  <g>
    <Shadow x={160} y={156} w={110} />
    <g className="ca-float">
      <path d="M126 40 H194 V72 a34 34 0 0 1 -68 0 Z" fill={K.butter} />
      <path d="M126 50 h-16 a14 14 0 0 0 16 24 M194 50 h16 a14 14 0 0 1 -16 24" fill="none" stroke={K.butterD} strokeWidth="6" />
      <rect x="152" y="104" width="16" height="22" fill={K.butterD} />
      <rect x="132" y="124" width="56" height="16" rx="5" fill={K.ink} />
      <path d={star(160, 66, 13)} fill={K.white} />
    </g>
    <g className="ca-sparkle">
      <path d={star(92, 56, 9)} fill={K.butter} />
      <path d={star(234, 44, 11)} fill={W.main} />
      <path d={star(232, 116, 7)} fill={K.mint} />
    </g>
    {a && <Pill x={160} y={22} text={a} />}
  </g>
);

export const SCENES = {
  icons: IconRow,
  coins: Coins,
  wallet: Wallet,
  keys: Keys,
  seed: Seed,
  network: Network,
  chain: Chain,
  send: Send,
  scale: Scale,
  candles: Candles,
  trend: Trend,
  bands: Bands,
  volume: Volume,
  gauge: Gauge,
  pie: Pie,
  stop: Stop,
  scam: Scam,
  calendar: Calendar,
  magnifier: Magnifier,
  checklist: Checklist,
  bulb: Bulb,
  bank: Bank,
  contract: Contract,
  speed: Speed,
  formula: Formula,
  gas: Gas,
  stake: Stake,
  pieces: Pieces,
  mining: Mining,
  swap: Swap,
  shield: Shield,
  robot: Robot,
  nft: Nft,
  airdrop: Airdrop,
  meme: Meme,
  mood: Mood,
  lever: Lever,
  journal: Journal,
  ship: Ship,
  book: Book,
  macd: Macd,
  shop: Shop,
  risk: Risk,
  agreement: Agreement,
  trophy: Trophy,
} satisfies Record<string, Scene>;

export type SceneName = keyof typeof SCENES;

/** Draw one scene. `label` is what a screen reader hears. */
export function SceneArt({ scene, props, label }: { scene: SceneName; props?: SceneProps; label: string }) {
  const S = SCENES[scene] ?? Trophy;
  return <Frame label={label}>{S(props ?? {})}</Frame>;
}

export { Tick, Cross, Coin };
