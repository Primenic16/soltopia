"use client";
// A world's missions as a winding path (one bubble per mission, then the mastery trophy).
// Any number of missions works: the bubbles zigzag on a fixed pattern and the line is drawn
// through their centres. The mentor stands beside the path where it bends away.
import Link from "next/link";
import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import type { MissionSummary } from "@/lib/campaign/types";
import type { MissionLock } from "@/lib/campaign/unlocks";
import type { ProgressionState } from "@/lib/progression";
import type { Mentor } from "@/content/mentors";
import { Stars } from "@/components/ui";
import { missionHref } from "./CampaignMap";
import { MoodFace } from "./Motion";
import { Icon } from "@/components/ui/kit";

const STEP = 136; // vertical distance between bubbles, px
const WIDTH = 340; // path box width, px
const SWING = [0, -62, -92, -62, 0, 62, 92, 62]; // horizontal offset per stop, repeating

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

  // Open on the mission you're on, like a game map (only once you're past the first few).
  useEffect(() => {
    if (openIndex >= 3) current.current?.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
  }, [openIndex, reduce]);

  const x = (i: number) => WIDTH / 2 + SWING[i % SWING.length];
  const y = (i: number) => i * STEP + 48;
  const height = (stops.length - 1) * STEP + 150;
  const line = stops.map((_, i) => `${x(i)},${y(i)}`).join(" ");
  // How far the path is done: up to the last cleared stop.
  const doneUpTo = stops.reduce((n, m, i) => (p.missions[m.id] ? i : n), -1);
  const doneLine = stops
    .slice(0, doneUpTo + 1)
    .map((_, i) => `${x(i)},${y(i)}`)
    .join(" ");

  return (
    <div className="path" style={{ height, width: WIDTH }}>
      <svg className="path__line" width={WIDTH} height={height} aria-hidden>
        <polyline points={line} className="path__track" />
        {doneUpTo > 0 && <polyline points={doneLine} className="path__done" />}
      </svg>

      {mentor && stops.length >= 3 && (
        <MoodFace who={mentor} mood="hello" className="path__mentor path__mentor--right" />
      )}
      {mentor && stops.length >= 7 && <MoodFace who={mentor} mood="think" className="path__mentor path__mentor--left" />}

      <ol className="path__stops">
        {stops.map((m, i) => {
          const lock = locks[m.id];
          const rec = p.missions[m.id];
          const mastery = m.kind === "mastery";
          const isCurrent = i === openIndex;
          const state = rec ? "is-done" : lock === "locked" ? "is-locked" : "is-open";
          const label = mastery ? "Mastery" : `${m.num}`;
          const name = `${mastery ? "Mastery challenge" : `Mission ${m.num}`}: ${m.title}${lock === "locked" ? ", locked" : rec ? `, ${rec.stars} of 3 stars` : ""}`;
          const bubble = (
            <>
              <span className="path__icon" aria-hidden>
                {mastery ? Icon.crown : rec ? Icon.check : lock === "locked" ? Icon.lock : label}
              </span>
            </>
          );
          return (
            <li
              key={m.id}
              className={`path__stop ${state}${mastery ? " is-mastery" : ""}${isCurrent ? " is-current" : ""}`}
              style={{ left: x(i), top: y(i) }}
            >
              {isCurrent && (
                <motion.span
                  className={`path__start ${SWING[i % SWING.length] > 0 ? "path__start--left" : "path__start--right"}`}
                  initial={reduce ? false : { opacity: 0, y: 6 }}
                  animate={reduce ? { opacity: 1 } : { opacity: 1, y: [0, -5, 0] }}
                  transition={reduce ? undefined : { y: { duration: 1.4, repeat: Infinity, ease: "easeInOut" }, opacity: { duration: 0.3 } }}
                >
                  Start
                </motion.span>
              )}
              {lock === "locked" ? (
                <span className="path__node" role="img" aria-label={name}>
                  {bubble}
                </span>
              ) : (
                <motion.span
                  className="path__bounce"
                  animate={isCurrent && !reduce ? { scale: [1, 1.07, 1] } : undefined}
                  transition={isCurrent ? { duration: 1.4, repeat: Infinity, ease: "easeInOut" } : undefined}
                  whileTap={reduce ? undefined : { scale: 0.9 }}
                >
                  <Link ref={isCurrent ? current : undefined} href={missionHref(worldId, m.id)} className="path__node" aria-label={name}>
                    {bubble}
                  </Link>
                </motion.span>
              )}
              <span className="path__label">{m.title}</span>
              {rec && <Stars n={rec.stars} />}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
