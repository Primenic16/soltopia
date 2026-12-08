// The painted island (static SVG). Stops, Sollie and labels sit on top as HTML.
import { memo, type ReactNode } from "react";
import {
  W, H, BANDS, band, coastL, coastR, islandOutline, smoothClosed, pathXAt, ISLAND_BOTTOM, ISLAND_TOP, STOPS,
} from "@/lib/mapLayout";
import {
  INK, Palm, Bush, Flower, Stall, Crate, Umbrella, Towel, LifeguardTower, Flag, Lifebuoy, Lighthouse, Rock,
  Jetty, Boat, Seaplane, Surfboard, SurfWave, Cloud, Easel, PaintPots, Sparkle, LabDome,
} from "./Scenery";

const y = (alt: number) => H - alt;

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** x in the free space beside the road at this altitude. side: -1 left, 1 right, 0 = widest */
function freeX(alt: number, side: -1 | 0 | 1 = 0, inset = 34) {
  const px = pathXAt(alt);
  const L = coastL(alt) + inset;
  const R = coastR(alt) - inset;
  const leftRoom = px - 42 - L;
  const rightRoom = R - (px + 42);
  const useLeft = side === -1 || (side === 0 && leftRoom > rightRoom);
  return useLeft ? L + Math.max(0, leftRoom) * 0.45 : R - Math.max(0, rightRoom) * 0.45;
}

function IslandArtInner() {
  const sand = smoothClosed(islandOutline(0));
  const grass = smoothClosed(islandOutline(-22));
  const lagoon = smoothClosed(islandOutline(30));
  const reef = smoothClosed(islandOutline(44));
  const r = rng(7);

  const items: { alt: number; node: ReactNode }[] = [];
  const add = (alt: number, node: ReactNode) => items.push({ alt, node });

  // ---- Start beach ----
  const sb = STOPS[0].alt;
  add(sb + 70, <Palm key="sp1" x={freeX(sb + 70, -1, 20)} y={y(sb + 70)} s={1.1} />);
  add(sb + 90, <Palm key="sp2" x={freeX(sb + 90, 1, 20)} y={y(sb + 90)} s={1} flip />);
  add(sb + 10, <Umbrella key="su" x={110} y={y(sb + 10)} color="#9945FF" />);
  add(sb - 4, <Towel key="st" x={140} y={y(sb - 4)} color="#14F195" />);
  add(sb - 10, <Umbrella key="su2" x={292} y={y(sb - 10)} color="#FF6B8B" />);
  add(sb + 130, <Bush key="sbu" x={freeX(sb + 130, 0)} y={y(sb + 130)} />);

  // ---- The Bazaar ----
  {
    const b = band("bazaar");
    const stallColors: [string, string][] = [["#FF6B8B", "#fff"], ["#9945FF", "#fff"], ["#14F195", "#fff"], ["#FFC94D", "#fff"], ["#00C2FF", "#fff"]];
    [80, 230, 360, 480, 600].forEach((o, i) => {
      const a = b.from + o;
      const [c1, c2] = stallColors[i % stallColors.length];
      add(a, <Stall key={`bs${i}`} x={freeX(a, i % 2 ? -1 : 1, 40)} y={y(a)} s={0.85} a={c1} b={c2} />);
    });
    [150, 300, 420, 540].forEach((o, i) => {
      const a = b.from + o;
      add(a, <Crate key={`bc${i}`} x={freeX(a, i % 2 ? 1 : -1, 26)} y={y(a)} fruit={["#FF6B8B", "#FFC94D", "#14F195", "#9945FF"][i]} />);
    });
    [40, 200, 520, 660].forEach((o, i) => {
      const a = b.from + o;
      add(a, <Palm key={`bp${i}`} x={freeX(a, i % 2 ? -1 : 1, 14)} y={y(a)} s={0.95} flip={i % 2 === 0} />);
    });
  }

  // ---- Lifeguard Beach ----
  {
    const b = band("lifeguard");
    const bay = (b.from + b.to) / 2 + 40;
    add(bay + 20, <LifeguardTower key="lt" x={coastL(bay + 20) + 26} y={y(bay + 20)} s={1.05} />);
    [-170, -90, 120, 200].forEach((o, i) => {
      const a = bay + o;
      add(a, <Flag key={`lf${i}`} x={coastL(a) + 30} y={y(a)} />);
    });
    add(bay + 300, <g key="floats">{Array.from({ length: 9 }, (_, k) => {
      const a = bay - 200 + k * 50;
      return <circle key={k} cx={coastL(a) - 26 + Math.sin(k) * 6} cy={y(a)} r={4} fill={k % 2 ? "#FFC94D" : "#FF6B8B"} stroke={INK} strokeWidth={1.8} />;
    })}</g>);
    add(bay - 40, <Lifebuoy key="lb" x={coastL(bay - 40) + 40} y={y(bay - 40)} />);
    [60, 170, 470, 620].forEach((o, i) => {
      const a = b.from + o;
      add(a, <Umbrella key={`lu${i}`} x={freeX(a, 1, 30)} y={y(a)} color={["#FF6B8B", "#FFC94D", "#00C2FF", "#9945FF"][i]} />);
    });
    [300, 700].forEach((o, i) => {
      const a = b.from + o;
      add(a, <Palm key={`lp${i}`} x={freeX(a, 1, 14)} y={y(a)} flip />);
    });
  }

  // ---- The Lighthouse ----
  const lhb = band("lighthouse");
  const lhAlt = (lhb.from + lhb.to) / 2 + 120;
  add(lhAlt, <Lighthouse key="lh" x={coastR(lhAlt) - 22} y={y(lhAlt)} s={1.05} />);
  {
    [-60, -30, 40].forEach((o, i) => {
      const a = lhAlt + o;
      add(a, <Rock key={`lr${i}`} x={coastR(a) - 16 - i * 14} y={y(a)} w={0.8 + i * 0.15} />);
    });
    for (let o = 40, i = 0; o < lhb.to - lhb.from - 20; o += 70, i++) {
      const a = lhb.from + o;
      const side = i % 2 ? 1 : -1;
      if (side === 1 && Math.abs(a - lhAlt) < 170) continue;
      const x = freeX(a, side, 18 + (i % 3) * 10);
      const k = i % 4;
      add(a, k === 0 ? <Palm key={`lpp${i}`} x={x} y={y(a)} flip={side === 1} /> : k === 1 ? <Bush key={`lb${i}`} x={x} y={y(a)} color="#4BE39A" /> : k === 2 ? <Rock key={`lrk${i}`} x={x} y={y(a)} w={0.9} /> : <Bush key={`lb${i}`} x={x} y={y(a)} color="#2FCB7E" s={0.8} />);
    }
  }

  // ---- Rainbow Dunes ----
  const db = band("dunes");
  {
    add(db.from + 260, <Easel key="de" x={freeX(db.from + 260, 0, 30)} y={y(db.from + 260)} />);
    add(db.from + 520, <PaintPots key="dp" x={freeX(db.from + 520, 0, 30)} y={y(db.from + 520)} />);
    [120, 390, 650, 800].forEach((o, i) => {
      const a = db.from + o;
      add(a, <Sparkle key={`ds${i}`} x={freeX(a, i % 2 ? 1 : -1, 26)} y={y(a) - 10} color={["#FFC94D", "#fff", "#14F195", "#FF8FB0"][i]} />);
    });
  }

  // ---- Crater Lab (volcano) ----
  const cb = band("crater");

  // ---- volcano foot: jungle ----
  {
    const c = band("crater");
    [30, 110, 190, 270, 350, 430].forEach((o, i) => {
      const a = c.from + o;
      add(a, <Palm key={`vp${i}`} x={freeX(a, i % 2 ? 1 : -1, 14)} y={y(a)} flip={i % 2 === 0} s={0.95} />);
      add(a + 40, <Bush key={`vb${i}`} x={freeX(a + 40, i % 2 ? -1 : 1, 20)} y={y(a + 30)} />);
    });
  }

  // flowers and bushes sprinkled on grass everywhere
  for (let a = ISLAND_BOTTOM + 260; a < cb.from + 80; a += 46) {
    const x = freeX(a, r() > 0.5 ? 1 : -1, 22 + r() * 30);
    if (a > db.from && a < db.to) continue;
    if (Math.abs(a - lhAlt) < 150) continue;
    add(a, r() > 0.55 ? <Flower key={`f${a}`} x={x} y={y(a)} s={0.9} color={["#FF8FB0", "#C9A6FF", "#fff"][Math.floor(r() * 3)]} /> : null);
  }

  items.sort((p, q) => q.alt - p.alt); // far (higher) first, near (lower) last

  // Rainbow stripes (Chamarel-style coloured earth), wavy, inside the dunes band
  const duneColors = ["#C9A6FF", "#FFB3C7", "#FFC59E", "#FFE27A", "#A8F5D0", "#A6E6FF", "#E3B98F"];
  const stripes: string[] = [];
  {
    const h = (db.to - db.from + 60) / duneColors.length;
    for (let i = 0; i < duneColors.length; i++) {
      const a0 = db.from - 30 + i * h;
      const a1 = a0 + h + 2;
      const top = `M0 ${y(a1)} C 100 ${y(a1) - 30}, 200 ${y(a1) + 26}, 400 ${y(a1) - 18}`;
      stripes.push(`${top} L400 ${y(a0) - 18} C 200 ${y(a0) + 26}, 100 ${y(a0) - 30}, 0 ${y(a0)} Z`);
    }
  }

  // Volcano: concave slopes from the jungle up to a wide crater
  const sumAlt = ISLAND_TOP - 70;
  const vBase = sumAlt - 300; // the cone sits on top; jungle below
  const vL = coastL(vBase) - 6;
  const vR = coastR(vBase) + 6;
  const rimL = 128;
  const rimR = 272;
  const volcano = `M${vL} ${y(vBase - 120)} C ${vL + 110} ${y(vBase - 60)}, ${rimL - 10} ${y(sumAlt - 150)}, ${rimL} ${y(sumAlt)} L ${rimR} ${y(sumAlt)} C ${rimR + 10} ${y(sumAlt - 150)}, ${vR - 110} ${y(vBase - 60)}, ${vR} ${y(vBase - 120)} C ${vR - 60} ${y(vBase - 190)}, ${vL + 60} ${y(vBase - 190)}, ${vL} ${y(vBase - 120)} Z`;
  const gullies = [0.12, 0.3, 0.5, 0.7, 0.88].map((t) => {
    const top = rimL + t * (rimR - rimL);
    const bot = vL + t * (vR - vL);
    return `M${top} ${y(sumAlt) + 14} C ${top + (t - 0.5) * 20} ${y(sumAlt - 130)}, ${bot - (t - 0.5) * 60} ${y(vBase - 20)}, ${bot} ${y(vBase - 90)}`;
  });
  const crater = { cx: 200, cy: y(sumAlt) + 2, rx: 76, ry: 20 };

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" aria-hidden="true">
      <defs>
        <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8FE3FF" />
          <stop offset="1" stopColor="#4CCBF5" />
        </linearGradient>
        <linearGradient id="slope" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#B48BF0" />
          <stop offset="0.55" stopColor="#CDB2F7" />
          <stop offset="1" stopColor="#E4D6FF" />
        </linearGradient>
        <clipPath id="grassClip">
          <path d={grass} />
        </clipPath>
        <clipPath id="islandClip">
          <path d={sand} />
        </clipPath>
      </defs>

      {/* sea */}
      <rect width={W} height={H} fill="url(#sea)" />
      {Array.from({ length: 70 }, (_, i) => {
        const rr = rng(100 + i);
        const wx = rr() * W;
        const wy = rr() * H;
        return <path key={i} d={`M${wx} ${wy} q 5 -4 10 0 q 5 -4 10 0`} stroke="#fff" strokeOpacity={0.7} strokeWidth={2} fill="none" strokeLinecap="round" />;
      })}

      {/* reef + lagoon */}
      <path d={reef} fill="none" stroke="#fff" strokeWidth={3} strokeDasharray="2 9" strokeLinecap="round" opacity={0.9} />
      <path d={lagoon} fill="#A9EFF0" />
      {/* island */}
      <path d={sand} fill="#FFE3A3" stroke={INK} strokeWidth={4} />
      <path d={grass} fill="#A6EBB9" stroke="#57C98A" strokeWidth={3} />

      <g clipPath="url(#islandClip)">
        {/* the start beach: wide sand at the bottom */}
        <ellipse cx={200} cy={y(STOPS[0].alt - 40)} rx={240} ry={150} fill="#FFE3A3" />
        <path d={`M-20 ${y(STOPS[0].alt + 92)} C 80 ${y(STOPS[0].alt + 130)}, 300 ${y(STOPS[0].alt + 60)}, 420 ${y(STOPS[0].alt + 118)}`} stroke="#57C98A" strokeWidth={3} fill="none" />
        {/* lifeguard beach sand along the bay */}
        {(() => {
          const b = band("lifeguard");
          return <ellipse cx={coastL((b.from + b.to) / 2 + 40) + 10} cy={y((b.from + b.to) / 2 + 40)} rx={80} ry={300} fill="#FFE3A3" />;
        })()}
      </g>

      <g clipPath="url(#grassClip)">
        {/* bazaar plaza */}
        {(() => {
          const b = band("bazaar");
          return <ellipse cx={200} cy={y((b.from + b.to) / 2)} rx={118} ry={(b.to - b.from) / 2 - 60} fill="#FFF0C4" stroke="#F2D08C" strokeWidth={3} strokeDasharray="10 8" />;
        })()}
        {/* rainbow dunes */}
        {stripes.map((d, i) => (
          <path key={i} d={d} fill={duneColors[i]} stroke={INK} strokeOpacity={0.35} strokeWidth={2} />
        ))}
        {/* volcano */}
        <path d={volcano} fill="url(#slope)" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        {gullies.map((d, i) => (
          <path key={i} d={d} stroke="#9F73E6" strokeOpacity={0.55} strokeWidth={i % 2 ? 6 : 4} fill="none" strokeLinecap="round" />
        ))}
      </g>

      {/* crater rim + lab */}
      <ellipse cx={crater.cx} cy={crater.cy + 4} rx={crater.rx + 6} ry={crater.ry + 6} fill="#8C63D9" stroke={INK} strokeWidth={3} />
      <ellipse {...crater} fill="#5E3DA8" stroke={INK} strokeWidth={2.4} />
      <ellipse cx={crater.cx} cy={crater.cy + 4} rx={crater.rx - 12} ry={crater.ry - 8} fill="#14F195" opacity={0.6} />
      <LabDome x={200} y={crater.cy + 6} s={0.9} />
      <Cloud x={126} y={crater.cy - 64} s={0.45} />
      <Cloud x={284} y={crater.cy - 84} s={0.4} />

      {/* sea life outside the island */}
      {(() => {
        const sa = STOPS[0].alt;
        const harbour = { x: coastR(ISLAND_BOTTOM + 120) - 30, a: ISLAND_BOTTOM + 120 };
        const lg = band("lifeguard");
        const tAlt = db.from + 560; // Teo's surf spot (Live Rounds)
        const bAlt = db.from + 470; // Bruno's jetty (Replay your trades)
        return (
          <g>
            {/* The Harbour */}
            <Jetty x={harbour.x} y={y(harbour.a)} len={64} />
            <Boat x={harbour.x + 50} y={y(harbour.a + 30)} color="#9945FF" />
            <Boat x={harbour.x + 40} y={y(harbour.a - 34)} color="#FF6B8B" sail="#BFFBE4" s={0.85} />
            {/* Ravi's seaplane in the lagoon */}
            <Seaplane x={44} y={y(sa + 40)} s={0.95} />
            {/* boats in the lifeguard lagoon */}
            <Boat x={coastL(lg.from + 240) - 70} y={y(lg.from + 240)} color="#FFC94D" s={0.7} />
            {/* Teo's surf */}
            <SurfWave x={coastL(tAlt) - 26} y={y(tAlt)} s={0.9} />
            <SurfWave x={coastL(tAlt + 50) - 22} y={y(tAlt + 50)} s={0.7} />
            <Surfboard x={coastL(tAlt) + 12} y={y(tAlt - 8)} />
            {/* Bruno's jetty */}
            <Jetty x={coastR(bAlt) - 12} y={y(bAlt)} len={48} />
            <Boat x={coastR(bAlt + 60) + 22} y={y(bAlt + 60)} color="#00C2FF" s={0.7} />
          </g>
        );
      })()}

      {/* props, far to near */}
      {items.map((it) => it.node)}

      {/* sky above the summit */}
      <Cloud x={70} y={y(ISLAND_TOP + 20)} s={0.9} />
      <Cloud x={330} y={y(ISLAND_TOP - 30)} s={0.8} />
      <Cloud x={340} y={y(band("dunes").to - 40)} s={0.6} />
      <Cloud x={60} y={y(band("lighthouse").from + 90)} s={0.55} />
      {BANDS.length > 0 && null}
    </svg>
  );
}

export const IslandArt = memo(IslandArtInner);
