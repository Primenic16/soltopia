"use client";
// A world's missions as a winding road (owner's bear-app reference, 2026-12-10): a soft sand road
// with a dashed centre line curves through hexagon badges, one per mission, then the mastery
// badge. The current mission has a "Go!" tag, and a card pinned at the bottom starts it.
// Any number of missions works. The road makes wide S-bends across the screen (owner, 2026-12-10:
// "make the roads do S", "multiple variations of S"): each bend has its own length and width, and
// the pattern is seeded by the world, so no two worlds and no two stretches look the same. Stops sit
// on the road. The mentor and the world's painted props stand beside it, away from badges and labels.

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import type { MissionSummary } from "@/lib/campaign/types";
import type { MissionLock } from "@/lib/campaign/unlocks";
import type { ProgressionState } from "@/lib/progression";
import type { Mentor } from "@/content/mentors";
import { Stars } from "@/components/ui";
import { missionHref } from "./CampaignMap";
import { missionCode } from "@/lib/campaign/code";
import { MoodFace } from "./Motion";
import { HighlightLast, Icon, NextArrow } from "@/components/ui/kit";

const STEP = 172; // vertical distance between stops, px
const STEP_NARROW = 204; // the same below 400 px wide
const MIN_W = 272; // road box width on the narrowest phones (320 px screens), px; grows with the screen up to MAX_W
const MAX_W = 560;
const LABEL = 150; // stop label width: stops stay this far from the edges
const PROP_W = 84; // painted prop width, px

/** Painted props per world, placed beside the road (flat 2D, no outlines). */
const PROPS: Record<string, { src: string; flip?: boolean }[]> = {
  "wallets-safety": [
    { src: "lifeguard_tower" },
    { src: "lifeguard_chest" },
    { src: "lifeguard_palm", flip: true },
    { src: "lifeguard_can" },
    { src: "lifeguard_flag", flip: true },
    { src: "lifeguard_pouch" },
    { src: "lifeguard_bush" },
    { src: "lifeguard_shades" },
  ],
};

/** Small seeded random (mulberry32) so each world's road is stable but different. */
function seeded(text: string) {
  let s = 0;
  for (const ch of text) s = (Math.imul(s, 31) + ch.charCodeAt(0)) | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The road's centre line x(y): a run of half-bends that alternate sides (an S every two), each with
 *  its own length (1.1–2.4 stops) and width (72–100% of the room), starting on a world-seeded side. */
function sCurve(worldId: string, width: number, height: number) {
  const r = seeded(worldId);
  const mid = width / 2;
  const room = mid - LABEL / 2 + 12; // labels may reach into the page gutter a little
  const bends: { y0: number; len: number; amp: number }[] = [];
  let dir = r() < 0.5 ? -1 : 1;
  for (let y0 = -STEP * 0.6 * r(); y0 < height + STEP; ) {
    const len = STEP * (1.1 + r() * 1.3);
    bends.push({ y0, len, amp: dir * room * (0.72 + r() * 0.28) });
    y0 += len;
    dir = -dir;
  }
  return (y: number) => {
    const b = bends.find((k) => y < k.y0 + k.len) ?? bends[bends.length - 1];
    return mid + b.amp * Math.sin((Math.PI * (y - b.y0)) / b.len);
  };
}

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
  worldNum,
  stops,
  locks,
  p,
  mentor,
}: {
  worldId: string;
  /** For the syllabus codes on the badges (1.1, 1.2 ... 1.M). */
  worldNum: number;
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

  // The road is as wide as the screen allows (phones first), so the S-bends cross the screen.
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(MIN_W);
  useEffect(() => {
    const el = box.current?.parentElement;
    if (!el) return;
    const fit = () => setWidth(Math.max(MIN_W, Math.min(MAX_W, el.clientWidth - 8)));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Narrow phones: labels wrap to two lines, so stops get more room (the Go! tag must clear the label above it).
  const step = width < 400 ? STEP_NARROW : STEP;
  const height = (stops.length - 1) * step + 170;
  const cx = sCurve(worldId, width, height);
  const y = (i: number) => i * step + 70;
  const x = (i: number) => cx(y(i));
  const along = (y0: number, y1: number) => {
    const out: [number, number][] = [];
    for (let yy = y0; yy < y1; yy += 22) out.push([cx(yy), yy]);
    out.push([cx(y1), y1]);
    return out;
  };
  const full = road(along(0, height + 10));
  // How far the road is done: up to the last cleared stop.
  const doneUpTo = stops.reduce((n, m, i) => (p.missions[m.id] ? i : n), -1);
  const done = doneUpTo >= 0 ? road(along(0, y(doneUpTo))) : "";
  const storyCount = stops.filter((s) => s.kind !== "mastery").length;

  // Beside the road: the mentor (twice on long roads) and the world's painted props, each in a gap
  // between two stops, on whichever edge is clear of the road, both badges and their labels.
  const spot = (i: number, w: number) => {
    const ym = (y(i) + y(i + 1)) / 2;
    const fits = (px: number) =>
      Math.abs(px - cx(ym)) > w / 2 + 34 && Math.abs(px - x(i)) > LABEL / 2 + w / 2 - 6 && Math.abs(px - x(i + 1)) > 50 + w / 2;
    const px = [w / 2 + 4, width - w / 2 - 4].filter(fits).sort((a, b) => Math.abs(b - cx(ym)) - Math.abs(a - cx(ym)))[0];
    return px === undefined ? undefined : { x: px, y: ym };
  };
  const gaps = stops.slice(0, -1).map((_, i) => i);
  const MENTOR_W = width < 380 ? 104 : 124;
  const mentors: { x: number; y: number; mood: "hello" | "think"; gap: number }[] = [];
  for (const [from, mood] of [[0, "hello"], [5, "think"]] as const) {
    if (stops.length < from + 3) continue;
    const g = gaps.find((i) => i >= from && spot(i, MENTOR_W));
    if (g !== undefined) mentors.push({ ...spot(g, MENTOR_W)!, mood, gap: g });
  }
  const set = PROPS[worldId] ?? [];
  const props = set.length
    ? gaps.flatMap((i) => {
        if (mentors.some((m) => Math.abs(m.gap - i) < 1)) return [];
        const s = spot(i, PROP_W);
        if (!s) return [];
        return [{ ...set[i % set.length], x: s.x, y: s.y + 40, right: s.x > width / 2 }];
      })
    : [];

  return (
    <>
      <div className="trail" ref={box} style={{ height, width }}>
        <svg className="trail__road" width={width} height={height} aria-hidden>
          <path d={full} className="trail__shadow" />
          <path d={full} className="trail__edge" />
          <path d={full} className="trail__sand" />
          <path d={full} className="trail__dash" />
          {done && <path d={done} className="trail__dash is-done" />}
        </svg>

        {props.map((pr, k) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={k} src={`/art/props/${pr.src}.webp`} alt="" aria-hidden className={`trail__prop${pr.flip && pr.right ? " is-flipped" : ""}`} style={{ left: pr.x, top: pr.y }} />
        ))}
        {mentor &&
          mentors.map((m) => (
            <div key={m.mood} className="trail__mentorbox" style={{ top: m.y - MENTOR_W / 2, left: m.x - MENTOR_W / 2, width: MENTOR_W }}>
              <MoodFace who={mentor} mood={m.mood} className="trail__mentor" />
            </div>
          ))}

        <ol className="trail__stops">
          {stops.map((m, i) => {
            const lock = locks[m.id];
            const rec = p.missions[m.id];
            const mastery = m.kind === "mastery";
            const isCurrent = i === openIndex;
            const state = rec ? "is-done" : lock === "locked" ? "is-locked" : "is-open";
            const name = `${mastery ? `${missionCode(worldNum, m)}, CoinGecko Challenge` : `Mission ${missionCode(worldNum, m)}`}: ${m.title}${isCurrent ? ", start here" : lock === "locked" ? ", locked" : rec ? `, ${rec.stars} of 3 stars` : ""}`;
            const badge = <Hex>{mastery ? Icon.crown : rec ? Icon.check : lock === "locked" ? Icon.lock : <b className="trail__code">{missionCode(worldNum, m)}</b>}</Hex>;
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
                  {(rec || mastery || lock === "locked") && <span className="trail__labelcode">{missionCode(worldNum, m)}</span>}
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
          <Hex>{next.kind === "mastery" ? Icon.crown : <b className="trail__code">{missionCode(worldNum, next)}</b>}</Hex>
          <div className="trail__cardtext">
            <p className="trail__cardeyebrow">{next.kind === "mastery" ? `${missionCode(worldNum, next)} · CoinGecko Challenge` : `Mission ${missionCode(worldNum, next)}`}</p>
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
