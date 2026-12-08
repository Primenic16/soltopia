"use client";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef } from "react";
import { IslandArt } from "./IslandArt";
import { CandleStop, type StopState } from "./CandleStop";
import { INK } from "./Scenery";
import { ALL_UNITS, LANDS } from "@/data/curriculum";
import { castImg, CAST, type CastId } from "@/data/cast";
import { W, H, STOPS, ROAD_D, ROAD_SAMPLES, STOP_SAMPLE, band, coastL, coastR, ISLAND_BOTTOM } from "@/lib/mapLayout";
import { type Progress, unitDone, unitComplete } from "@/lib/progress";

export type SpotId = "harbour" | "seaplane" | "surf" | "jetty";

export interface IslandMapHandle {
  focusSollie: (smooth?: boolean) => void;
}

interface Props {
  progress: Progress;
  stop: number; // where Sollie should be (0 = beach)
  onArrive: (stop: number) => void;
  onOpenUnit: (unitIndex: number) => void;
  onLocked: () => void;
  onSpot: (id: SpotId) => void;
}

const pct = (x: number, y: number) => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` });

const SPOTS: { id: SpotId; who: CastId; label: string; x: number; y: number }[] = (() => {
  const db = band("dunes");
  const sa = STOPS[0].alt;
  return [
    { id: "harbour", who: "bandit", label: "The Harbour", x: coastR(ISLAND_BOTTOM + 120) + 4, y: H - (ISLAND_BOTTOM + 190) },
    { id: "seaplane", who: "ravi", label: "Market weather", x: 52, y: H - (sa + 120) },
    { id: "surf", who: "teo", label: "Live Rounds", x: coastL(db.from + 560) - 6, y: H - (db.from + 640) },
    { id: "jetty", who: "bruno", label: "Replay", x: coastR(db.from + 470) + 2, y: H - (db.from + 400) },
  ];
})();

export const IslandMap = forwardRef<IslandMapHandle, Props>(function IslandMap(
  { progress, stop, onArrive, onOpenUnit, onLocked, onSpot },
  ref,
) {
  const mapRef = useRef<HTMLDivElement>(null);
  const sollieRef = useRef<HTMLDivElement>(null);
  const doneRoadRef = useRef<SVGPathElement>(null);
  const posRef = useRef<number>(STOP_SAMPLE[stop]); // current sample index (float)
  const shownStop = useRef(stop);
  const anim = useRef<number | null>(null);

  // where on the page (px) is a map point
  const toPage = useCallback((x: number, y: number) => {
    const el = mapRef.current!;
    const r = el.getBoundingClientRect();
    return { px: r.left + (x / W) * r.width, py: r.top + window.scrollY + (y / H) * r.height };
  }, []);

  const camera = useCallback(
    (x: number, y: number, smooth: boolean) => {
      const { py } = toPage(x, y);
      const top = py - window.innerHeight * 0.55;
      window.scrollTo({ top: Math.max(0, top), behavior: smooth ? "smooth" : "instant" });
    },
    [toPage],
  );

  const place = useCallback((pos: number, hop = 0) => {
    const i = Math.max(0, Math.min(ROAD_SAMPLES.length - 1, pos));
    const i0 = Math.floor(i);
    const i1 = Math.min(ROAD_SAMPLES.length - 1, i0 + 1);
    const t = i - i0;
    const x = ROAD_SAMPLES[i0][0] + (ROAD_SAMPLES[i1][0] - ROAD_SAMPLES[i0][0]) * t;
    const y = ROAD_SAMPLES[i0][1] + (ROAD_SAMPLES[i1][1] - ROAD_SAMPLES[i0][1]) * t;
    const s = sollieRef.current;
    if (s) {
      s.style.left = `${(x / W) * 100}%`;
      s.style.top = `${(y / H) * 100}%`;
      s.style.setProperty("--hop", `${-hop}px`);
      // face the way we walk
      const dir = ROAD_SAMPLES[i1][0] - ROAD_SAMPLES[i0][0];
      if (Math.abs(dir) > 0.3) s.style.setProperty("--face", dir < 0 ? "-1" : "1");
    }
    // the mint "done" road follows Sollie
    const d = doneRoadRef.current;
    if (d) {
      const pts = ROAD_SAMPLES.slice(0, i0 + 1).concat([[x, y]]);
      d.setAttribute("d", "M" + pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("L"));
    }
    return { x, y };
  }, []);

  useImperativeHandle(ref, () => ({
    focusSollie(smooth = true) {
      const i = Math.round(posRef.current);
      camera(ROAD_SAMPLES[i][0], ROAD_SAMPLES[i][1], smooth);
    },
  }));

  // first paint: put Sollie on his stop and the camera on him
  useLayoutEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    const { x, y } = place(posRef.current);
    camera(x, y, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // walk when the target stop changes
  useEffect(() => {
    if (stop === shownStop.current) return;
    const from = posRef.current;
    const to = STOP_SAMPLE[stop];
    const dist = Math.abs(to - from);
    const dur = Math.min(2600, 700 + dist * 28);
    const t0 = performance.now();
    if (anim.current) cancelAnimationFrame(anim.current);
    sollieRef.current?.classList.add("sollie--walking");
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / dur);
      const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      const pos = from + (to - from) * e;
      posRef.current = pos;
      const hop = Math.abs(Math.sin(k * Math.PI * Math.max(2, Math.round(dist / 10)))) * 9;
      const { x, y } = place(pos, k < 1 ? hop : 0);
      camera(x, y, false);
      if (k < 1) anim.current = requestAnimationFrame(tick);
      else {
        anim.current = null;
        shownStop.current = stop;
        sollieRef.current?.classList.remove("sollie--walking");
        onArrive(stop);
      }
    };
    anim.current = requestAnimationFrame(tick);
    return () => {
      if (anim.current) cancelAnimationFrame(anim.current);
    };
  }, [stop, place, camera, onArrive]);

  const current = stop - 1; // unit index Sollie is on (-1 = beach)
  const arrivedLand = (landIdx: number) => {
    const first = ALL_UNITS.findIndex((u) => u.landId === LANDS[landIdx].id);
    return current >= first;
  };

  return (
    <div ref={mapRef} className="island relative w-full select-none" style={{ aspectRatio: `${W} / ${H}` }}>
      <IslandArt />

      {/* the road */}
      <svg viewBox={`0 0 ${W} ${H}`} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
        <path d={ROAD_D} fill="none" stroke={INK} strokeWidth={21} strokeLinecap="round" strokeLinejoin="round" />
        <path d={ROAD_D} fill="none" stroke="#FFF6E0" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" />
        <path ref={doneRoadRef} fill="none" stroke="#14F195" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" />
        <path d={ROAD_D} fill="none" stroke="#2B1A3D" strokeOpacity={0.18} strokeWidth={2.4} strokeDasharray="1 11" strokeLinecap="round" />
      </svg>

      {/* welcome sign at the beach */}
      <div className="map-sign map-sign--start" style={pct(STOPS[0].x, STOPS[0].y + 62)}>
        <b>Soltopia</b>
        <span>Start here</span>
      </div>

      {/* land signs + teachers */}
      {LANDS.map((land, li) => {
        const b = band(land.id);
        const here = arrivedLand(li);
        const x = 200;
        const y = H - b.signAlt;
        return (
          <div key={land.id} className="land-sign" style={pct(x, y)}>
            <div className="land-sign__board">
              <span className="land-sign__num">Land {land.num} · {land.topic}</span>
              <b>{land.place}</b>
            </div>
            <img
              src={castImg(land.teacher)}
              alt={here ? CAST[land.teacher].name : "A teacher you have not met yet"}
              className={`land-sign__teacher ${here ? "" : "land-sign__teacher--hidden"}`}
              draggable={false}
            />
          </div>
        );
      })}

      {/* side spots: league + live hosts */}
      {SPOTS.map((s) => (
        <button key={s.id} type="button" className="spot" style={pct(s.x, s.y)} onClick={() => onSpot(s.id)} aria-label={`${s.label} with ${CAST[s.who].name}`}>
          <img src={castImg(s.who)} alt="" draggable={false} />
          <span>{s.label}</span>
        </button>
      ))}

      {/* summit flag */}
      <div className="map-sign map-sign--summit" style={pct(200, 38)}>
        <b>The Crater Lab</b>
        <span>Summit</span>
      </div>

      {/* stops */}
      {ALL_UNITS.map((u, i) => {
        const p = STOPS[i + 1];
        const state: StopState = unitComplete(progress, u) ? "done" : i === current ? "current" : i < current ? "done" : "locked";
        return (
          <CandleStop
            key={u.id}
            unit={u}
            index={i}
            state={state}
            doneSteps={unitDone(progress, u)}
            x={(p.x / W) * 100}
            y={(p.y / H) * 100}
            onTap={() => (state === "locked" ? onLocked() : onOpenUnit(i))}
          />
        );
      })}

      {/* current stop label */}
      {current >= 0 && current < ALL_UNITS.length && (
        <div className="stop-label" style={pct(STOPS[current + 1].x, STOPS[current + 1].y)} data-side={STOPS[current + 1].x > 200 ? "left" : "right"}>
          <b>{ALL_UNITS[current].title}</b>
          <span>
            {unitDone(progress, ALL_UNITS[current])}/{ALL_UNITS[current].steps.length}
          </span>
        </div>
      )}

      {/* Sollie */}
      <div ref={sollieRef} className="sollie" aria-label="Sollie, you are here">
        <img src={castImg("sollie")} alt="" draggable={false} />
      </div>
    </div>
  );
});
