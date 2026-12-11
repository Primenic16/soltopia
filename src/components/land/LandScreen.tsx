"use client";
// Level 2: one land at a time, Duolingo-style. The land's scene sits at the top,
// the path of stops goes down the screen, and you only scroll up and down.
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { ALL_STEPS, LANDS, LIVE_HOST, type Land, type PathStep } from "@/data/curriculum";
import { castImg, CAST } from "@/data/cast";
import { LAND_LOOK, LAND_PROPS, LAND_SPOTS, SCENES, propImg, sceneImg, type SpotId } from "@/data/landArt";
import type { Progress } from "@/lib/progress";
import { MyAvatar } from "../Avatar";
import { type StopState } from "../island/CandleStop";
import { LevelStop } from "./LevelStop";
import { Bush, Flower, Palm, Stall, LifeguardTower, Lighthouse, Easel, PaintPots, LabDome, Umbrella, Boat, Rock, INK } from "../island/Scenery";

const ROW = 96; // px between stops
const BANNER = 104; // unit banner block
// The road makes S-bends across the screen: each bend is 3-5 stops long and 84-120px deep,
// alternating sides, so no two stretches look the same. Same shape every visit (seeded per land).
function bends(count: number, seed0: number) {
  let seed = seed0 * 131 + 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const xs: number[] = [];
  let sign = rnd() < 0.5 ? -1 : 1;
  while (xs.length < count) {
    const len = 3 + Math.floor(rnd() * 3);
    const amp = 84 + rnd() * 36;
    for (let j = 0; j < len && xs.length < count; j++) xs.push(Math.round(sign * amp * Math.sin((Math.PI * (j + 0.5)) / len)));
    sign = -sign;
  }
  return xs;
}

interface Item {
  step: PathStep;
  globalIdx: number;
  x: number;
  y: number;
}

function layout(land: Land) {
  const xs = bends(land.units.reduce((n, u) => n + u.steps.length, 0), LANDS.indexOf(land) + 1);
  const items: Item[] = [];
  const banners: { unitNum: number; title: string; y: number; live: boolean; unitId: string }[] = [];
  let y = 74;
  let k = 0;
  land.units.forEach((u, ui) => {
    banners.push({ unitNum: ui + 1, title: u.title, y, live: !!u.live, unitId: u.id });
    y += BANNER;
    u.steps.forEach((s) => {
      const globalIdx = ALL_STEPS.findIndex((a) => a.id === s.id);
      items.push({ step: ALL_STEPS[globalIdx], globalIdx, x: xs[k], y });
      k++;
      y += ROW;
    });
    y += 8;
  });
  return { items, banners, height: y + 40 };
}

export function LandScreen({
  land,
  progress,
  sollieIdx,
  onOpenStep,
  onLocked,
  onSpot,
  onTeacher,
  onIsland,
}: {
  land: Land;
  progress: Progress;
  /** index in ALL_STEPS where Sollie stands */
  sollieIdx: number;
  onOpenStep: (globalIdx: number) => void;
  onLocked: () => void;
  onSpot: (id: SpotId) => void;
  onTeacher: () => void;
  onIsland: () => void;
}) {
  const { items, banners, height } = useMemo(() => layout(land), [land]);
  const look = LAND_LOOK[land.id];
  const scroller = useRef<HTMLDivElement>(null);
  const pathRef = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  const landIdx = LANDS.indexOf(land);
  const next = LANDS[landIdx + 1];
  const here = items.find((it) => it.globalIdx === sollieIdx);
  const landDone = items.every((it) => progress.done.includes(it.step.id));

  const stateOf = (it: Item): StopState =>
    progress.done.includes(it.step.id) ? "done" : it.globalIdx === sollieIdx ? "current" : "locked";

  // Keep Sollie's stop in view: jump on open, glide after a lesson.
  const scrollToSollie = (smooth: boolean) => {
    const sc = scroller.current;
    const path = pathRef.current;
    if (!sc || !path) return;
    const y = here ? path.offsetTop + here.y : 0;
    sc.scrollTo({ top: Math.max(0, y - sc.clientHeight * 0.55), behavior: smooth ? "smooth" : "auto" });
  };
  useLayoutEffect(() => {
    first.current = true;
  }, [land.id]);
  useEffect(() => {
    // wait one frame so the scene image box has its size
    const id = requestAnimationFrame(() => {
      scrollToSollie(!first.current);
      first.current = false;
    });
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [land.id, sollieIdx]);

  // Decorations down both sides, same every visit.
  const deco = useMemo(() => {
    const out: { side: 0 | 1; y: number; kind: number; s: number; c: string }[] = [];
    let seed = landIdx * 97 + 13;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let y = 190; y < height - 30; y += 70 + rnd() * 60) {
      out.push({ side: rnd() < 0.5 ? 0 : 1, y, kind: Math.floor(rnd() * 3), s: 0.8 + rnd() * 0.5, c: look.deco[Math.floor(rnd() * look.deco.length)] });
    }
    return out;
  }, [height, landIdx, look.deco]);

  // Side characters live on the path, each alone beside a far-swung stop (one per unit, from unit 2 on, never right under a unit banner).
  const spots = useMemo(() => {
    const wide = items.filter((it) => Math.abs(it.x) >= 48).sort((a, b) => a.y - b.y);
    const picks: Item[] = [];
    for (const it of wide) {
      if (picks.length >= LAND_SPOTS[land.id].length) break;
      const unitNo = land.units.findIndex((u) => u.id === it.step.unit.id);
      const wantRight = picks.length % 2 === 1; // alternate sides so they don't all face one way
      if ((it.x < 0) !== wantRight) continue;
      if (unitNo < 1 || land.units[unitNo].steps[0].id === it.step.id || picks.some((p) => p.step.unit.id === it.step.unit.id)) continue;
      picks.push(it);
    }
    return LAND_SPOTS[land.id].slice(0, picks.length).map((s, i) => ({ ...s, at: picks[i] }));
  }, [items, land]);

  const props = useMemo(() => {
    const names = LAND_PROPS[land.id];
    if (!names) return [];
    const out: { name: string; side: 0 | 1; y: number; flip: boolean }[] = [];
    let k = 0;
    for (let y = 260; y < height - 40; y += 140) {
      const near = items.reduce((a, b) => (Math.abs(b.y - y) < Math.abs(a.y - y) ? b : a), items[0]);
      const side = (Math.abs(near?.x ?? 0) < 30 ? k % 2 : near.x < 0 ? 1 : 0) as 0 | 1; // away from the road
      // leave room for a side character standing on this side
      if (spots.some((sp) => (sp.at.x < 0 ? 1 : 0) === side && y > sp.at.y - 120 && y < sp.at.y + 260)) { k++; continue; }
      const name = names[k % names.length];
      out.push({ name, side, y, flip: side === 1 && (name === "palm" || name === "flag") });
      k++;
    }
    return out;
  }, [land.id, height, spots, items]);

  // Lingo-style road: one smooth curve through every stop (Catmull-Rom → Bézier).
  const road = (pts: { x: number; y: number }[]) => {
    if (pts.length < 2) return "";
    const P = pts.map((p) => ({ x: 150 + p.x, y: p.y }));
    let d = `M${P[0].x},${P[0].y}`;
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i - 1] ?? P[i], b = P[i], c = P[i + 1], e = P[i + 2] ?? c;
      d += ` C${b.x + (c.x - a.x) / 6},${b.y + (c.y - a.y) / 6} ${c.x - (e.x - b.x) / 6},${c.y - (e.y - b.y) / 6} ${c.x},${c.y}`;
    }
    return d;
  };
  const roadPts = [{ x: 0, y: 30 }, ...items];
  const hereIdx = items.findIndex((it) => it.globalIdx === sollieIdx);
  const walked = hereIdx >= 0 ? roadPts.slice(0, hereIdx + 2) : landDone ? roadPts : roadPts.slice(0, 1);
  const roadAll = road(roadPts);

  return (
    <div className="land" ref={scroller} style={{ ["--ground" as string]: look.ground, ["--sky" as string]: look.sky }}>
      <div className="land__col">
        <div className="land__scene">
          {SCENES.has(land.id) ? <img src={sceneImg(land.id)} alt={`${land.place} on Soltopia island`} /> : <SceneStandIn land={land} />}
          {/* the teacher stands on the open ground at the bottom of the scene */}
          <button type="button" className="land__teacher" onClick={onTeacher} aria-label={`Talk to ${CAST[land.teacher].name}`}>
            <img src={castImg(land.teacher)} alt="" className="ink" />
          </button>
        </div>

        <div className="land__path" ref={pathRef} style={{ height }}>
          {/* side props: painted ones where the land has them, else drawn in code */}
          {props.map((p, i) => (
            <img key={i} src={propImg(land.id, p.name)} alt="" className="land__prop" style={{ left: `calc(50% + ${p.side ? 146 : -146}px)`, top: p.y, transform: `translate(-50%, -100%)${p.flip ? " scaleX(-1)" : ""}` }} />
          ))}
          {!LAND_PROPS[land.id] && [0, 1].map((side) => (
            <svg key={side} className={`land__deco land__deco--${side ? "r" : "l"}`} width="96" height={height} viewBox={`0 0 96 ${height}`} aria-hidden>
              {deco
                .filter((d) => d.side === side && !items.some((it) => Math.abs(it.y - d.y) < 80 && (side ? it.x > 40 : it.x < -40)) && !spots.some((sp) => (sp.at.x < 0 ? 1 : 0) === side && d.y > sp.at.y - 230 && d.y < sp.at.y + 70))
                .map((d, i) => {
                  const x = side ? 54 : 42;
                  if (d.kind === 0) return <Bush key={i} x={x} y={d.y} s={d.s} color={land.id === "dunes" ? "#7FD9A8" : undefined} />;
                  if (d.kind === 1) return <Flower key={i} x={x} y={d.y} s={d.s * 1.3} color={d.c} />;
                  return land.id === "lifeguard" || land.id === "bazaar" ? <Palm key={i} x={x - 10} y={d.y + 10} s={d.s * 0.85} flip={!!side} /> : <Rock key={i} x={x} y={d.y} s={d.s} />;
                })}
            </svg>
          ))}

          {/* game-map road: a sandy track with a grass rim, pebbles along it */}
          <svg className="land__trail" width="300" height={height} viewBox={`0 0 300 ${height}`} aria-hidden>
            <path d={roadAll} fill="none" stroke="#6FBF4A" strokeWidth="70" strokeLinecap="round" />
            <path d={roadAll} fill="none" stroke="#C99A5A" strokeWidth="56" strokeLinecap="round" />
            <path d={roadAll} fill="none" stroke="#F1D49B" strokeWidth="50" strokeLinecap="round" />
            {walked.length > 1 && <path d={road(walked)} fill="none" stroke="#F7E2B4" strokeWidth="50" strokeLinecap="round" />}
            <path d={roadAll} fill="none" stroke="#DDB676" strokeWidth="7" strokeLinecap="round" strokeDasharray="0 46" transform="translate(-12 0)" />
            <path d={roadAll} fill="none" stroke="#DDB676" strokeWidth="5" strokeLinecap="round" strokeDasharray="0 61" transform="translate(13 6)" />
          </svg>


          {banners.map((b) => {
            const unitSteps = items.filter((it) => it.step.unit.id === b.unitId);
            const done = unitSteps.every((it) => progress.done.includes(it.step.id));
            const reached = unitSteps.some((it) => progress.done.includes(it.step.id) || it.globalIdx === sollieIdx);
            const host = b.live ? LIVE_HOST[b.title] : null;
            return (
              <div key={b.unitId} className={`unit-banner ${reached ? "" : "is-locked"} ${done ? "is-done" : ""} ${b.live ? "is-live" : ""}`} style={{ top: b.y }}>
                {host && <img src={castImg(host)} alt="" />}
                <div>
                  <span>
                    {b.live ? "Live" : `Unit ${b.unitNum}`}
                    {done ? " · done" : ""}
                  </span>
                  <b>{b.title}</b>
                </div>
              </div>
            );
          })}

          {spots.map((s) => {
            const right = s.at.x < 0; // stand across from the stop
            return (
              <button key={s.id} type="button" className="figure figure--path" style={{ left: `calc(50% + ${right ? 92 : -92}px)`, top: s.at.y + 30 }} onClick={() => onSpot(s.id)} aria-label={`${CAST[s.who].name}: ${s.label}`}>
                <img src={castImg(s.who)} alt="" className="ink" style={right ? { transform: "scaleX(-1)" } : undefined} />
                <span>{CAST[s.who].name}</span>
              </button>
            );
          })}

          {items.map((it) => {
            const st = stateOf(it);
            return (
              <LevelStop
                key={it.step.id}
                num={items.indexOf(it) + 1}
                state={st}
                kind={it.step.kind}
                label={`${it.step.unit.title}: ${it.step.title}`}
                x={`calc(50% + ${it.x}px)`}
                y={it.y}
                onTap={() => (st === "locked" ? onLocked() : onOpenStep(it.globalIdx))}
              />
            );
          })}

          {here && (
            <>
              <div className="stop-label" style={{ left: `calc(50% + ${here.x + (here.x > 0 ? -98 : 98)}px)`, top: here.y + 30, transform: here.x > 0 ? "translate(-100%, -50%)" : "translate(0, -50%)" }}>
                <span>{here.step.kind === "challenge" ? "Chart Challenge" : here.step.kind === "live" ? "Live" : `Lesson ${here.step.indexInUnit + 1} of 4`}</span>
                <b>{here.step.unit.title}</b>
              </div>
              <div className="land__pin" style={{ left: `calc(50% + ${here.x + (here.x > 0 ? -62 : 62)}px)`, top: here.y + 34 }} aria-label="You are here">
                <span className="land__pin-shape">
                  <MyAvatar size={50} />
                </span>
              </div>
            </>
          )}
        </div>

        {/* the way on */}
        <div className="land__end">
          {next ? (
            <div className={`next-land ${landDone ? "" : "is-locked"}`}>
              <img src={castImg(next.teacher)} alt="" className={landDone ? "" : "is-hidden"} />
              <div>
                <span>Next · Land {next.num}</span>
                <b>{next.place}</b>
                <small>{landDone ? "The clouds have lifted!" : `Finish ${land.place} to get there.`}</small>
              </div>
            </div>
          ) : (
            <div className="next-land">
              <img src={castImg("sollie")} alt="" />
              <div>
                <span>The top</span>
                <b>You climbed Soltopia!</b>
              </div>
            </div>
          )}
          <button type="button" className="btn btn--ghost" onClick={onIsland}>
            See the island
          </button>
        </div>
      </div>
    </div>
  );
}

/** Code-drawn scene until the ChatGPT art for this land lands in public/art/lands/. */
function SceneStandIn({ land }: { land: Land }) {
  const look = LAND_LOOK[land.id];
  return (
    <svg viewBox="0 0 400 600" className="scene-standin" aria-label={`${land.place} (sketch)`}>
      <rect width="400" height="600" fill={look.sky} />
      <path d="M0 250 C 80 200, 160 230, 220 180 C 290 130, 340 170, 400 150 V600 H0Z" fill="#6FC46A" stroke={INK} strokeWidth="4" />
      <path d="M0 330 C 120 300, 260 320, 400 300 V600 H0Z" fill={look.ground} stroke={INK} strokeWidth="4" />
      <g>
        {land.id === "bazaar" && (
          <>
            <Stall x={110} y={330} s={1.6} a="#9945FF" />
            <Stall x={290} y={330} s={1.6} a="#14F195" />
            <Boat x={200} y={250} s={1.4} />
          </>
        )}
        {land.id === "lifeguard" && (
          <>
            <LifeguardTower x={130} y={330} s={1.8} />
            <Umbrella x={280} y={330} s={1.6} color="#FF6B8B" />
          </>
        )}
        {land.id === "lighthouse" && <Lighthouse x={200} y={320} s={2.2} />}
        {land.id === "dunes" && (
          <>
            <Easel x={140} y={330} s={1.8} />
            <PaintPots x={270} y={330} s={1.8} />
          </>
        )}
        {land.id === "crater" && <LabDome x={200} y={320} s={2.2} />}
      </g>
      <text x="200" y="440" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="700" fontSize="34" fill={INK}>
        {land.place}
      </text>
    </svg>
  );
}
