"use client";
// A world's missions as a winding road (owner's bear-app reference, 2026-12-10): a soft sand road
// with a dashed centre line curves through hexagon badges, one per mission, then the mastery
// badge. The current mission has a "Go!" tag, and a card pinned at the bottom starts it.
// Any number of missions works: the stops zigzag on a fixed pattern and the road is a smooth
// curve through their centres. The mentor stands beside the road where it bends away.
import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import type { MissionSummary } from "@/lib/campaign/types";
import type { MissionLock } from "@/lib/campaign/unlocks";
import type { ProgressionState } from "@/lib/progression";
import type { Mentor } from "@/content/mentors";
import { Stars } from "@/components/ui";
import { missionHref } from "./CampaignMap";
import { MoodFace } from "./Motion";
import { HighlightLast, Icon, NextArrow } from "@/components/ui/kit";

const STEP = 172; // vertical distance between stops, px
const WIDTH = 340; // road box width, px
const SWING = [0, -78, -96, -46, 34, 92, 84, 24]; // horizontal offset per stop, repeating

/** A smooth curve through the points (Catmull-Rom turned into cubic Béziers). */
function road(pts: [number, number][]) {
  if (pts.length < 2) return "";
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? pts[i + 1];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`;
  }
  return d;
}

/** Pointy-top hexagon badge: a darker copy underneath gives it a thick bottom edge. */
function Hex({ children }: { children: ReactNode }) {
  const pts = "50,8 86,29 86,71 50,92 14,71 14,29";
  return (
    <span className="trail__hex">
      <svg viewBox="0 0 100 106" aria-hidden>
        <polygon className="trail__hexside" points={pts} transform="translate(0 8)" />
        <polygon className="trail__hexface" points={pts} />
      </svg>
      <span className="trail__icon" aria-hidden>
        {children}
      </span>
    </span>
  );
}

export function MissionPath({
  worldId,
  stops,
  locks,
  p,
  mentor,
}: {
  worldId: string;
  stops: MissionSummary[];
  locks: Record<string, MissionLock>;
  p: ProgressionState;
  mentor?: Mentor;
}) {
  const reduce = useReducedMotion();
  const current = useRef<HTMLAnchorElement>(null);
  const openIndex = stops.findIndex((m) => locks[m.id] === "open" && !p.missions[m.id]);
  const next = openIndex >= 0 ? stops[openIndex] : undefined;

  // Open on the mission you're on, like a game map (only once you're past the first few).
  useEffect(() => {
    if (openIndex >= 3) current.current?.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
  }, [openIndex, reduce]);

  const x = (i: number) => WIDTH / 2 + SWING[i % SWING.length];
  const y = (i: number) => i * STEP + 70;
  const height = (stops.length - 1) * STEP + 170;
  const pts = stops.map((_, i) => [x(i), y(i)] as [number, number]);
  // the road runs in from the top edge and out past the last stop
  const full = road([[x(0), 0], ...pts, [x(stops.length - 1), height + 10]]);
  // How far the road is done: up to the last cleared stop.
  const doneUpTo = stops.reduce((n, m, i) => (p.missions[m.id] ? i : n), -1);
  const done = doneUpTo >= 0 ? road([[x(0), 0], ...pts.slice(0, doneUpTo + 1)]) : "";
  const storyCount = stops.filter((s) => s.kind !== "mastery").length;

  return (
    <>
      <div className="trail" style={{ height, width: WIDTH }}>
        <svg className="trail__road" width={WIDTH} height={height} aria-hidden>
          <path d={full} className="trail__shadow" />
          <path d={full} className="trail__edge" />
          <path d={full} className="trail__sand" />
          <path d={full} className="trail__dash" />
          {done && <path d={done} className="trail__dash is-done" />}
        </svg>

        {mentor && stops.length >= 3 && <MoodFace who={mentor} mood="hello" className="trail__mentor trail__mentor--right" />}
        {mentor && stops.length >= 7 && <MoodFace who={mentor} mood="think" className="trail__mentor trail__mentor--left" />}

        <ol className="trail__stops">
          {stops.map((m, i) => {
            const lock = locks[m.id];
            const rec = p.missions[m.id];
            const mastery = m.kind === "mastery";
            const isCurrent = i === openIndex;
            const state = rec ? "is-done" : lock === "locked" ? "is-locked" : "is-open";
            const name = `${mastery ? "Mastery challenge" : `Mission ${m.num}`}: ${m.title}${isCurrent ? ", start here" : lock === "locked" ? ", locked" : rec ? `, ${rec.stars} of 3 stars` : ""}`;
            const badge = <Hex>{mastery ? Icon.crown : rec ? Icon.check : lock === "locked" ? Icon.lock : <b>{m.num}</b>}</Hex>;
            return (
              <li key={m.id} className={`trail__stop ${state}${mastery ? " is-mastery" : ""}${isCurrent ? " is-current" : ""}`} style={{ left: x(i), top: y(i) }}>
                {isCurrent && (
                  <motion.span
                    className="trail__go"
                    aria-hidden
                    initial={reduce ? false : { opacity: 0 }}
                    animate={reduce ? { opacity: 1 } : { opacity: 1, y: [0, -5, 0] }}
                    transition={reduce ? undefined : { y: { duration: 1.4, repeat: Infinity, ease: "easeInOut" }, opacity: { duration: 0.3 } }}
                  >
                    Go!
                  </motion.span>
                )}
                {lock === "locked" ? (
                  <span className="trail__node" role="img" aria-label={name}>
                    {badge}
                  </span>
                ) : (
                  <motion.span className="trail__bounce" whileTap={reduce ? undefined : { scale: 0.92 }}>
                    <Link ref={isCurrent ? current : undefined} href={missionHref(worldId, m.id)} className="trail__node" aria-label={name}>
                      {badge}
                    </Link>
                  </motion.span>
                )}
                <span className="trail__label" aria-hidden>
                  {rec && <span className="trail__tick">{Icon.check}</span>}
                  {m.title}
                </span>
                {rec && <Stars n={rec.stars} />}
              </li>
            );
          })}
        </ol>
      </div>

      {next && (
        <aside className="trail__card" aria-label="Next mission">
          <Hex>{next.kind === "mastery" ? Icon.crown : <b>{next.num}</b>}</Hex>
          <div className="trail__cardtext">
            <p className="trail__cardeyebrow">{next.kind === "mastery" ? "Mastery challenge" : `Mission ${next.num} of ${storyCount}`}</p>
            <h2 className="trail__cardtitle">
              <HighlightLast text={next.title} />
            </h2>
          </div>
          <Link href={missionHref(worldId, next.id)} className="trail__cardgo">
            Start <NextArrow />
          </Link>
        </aside>
      )}
    </>
  );
}
