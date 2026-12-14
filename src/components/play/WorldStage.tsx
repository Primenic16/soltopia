"use client";
// The world as a stage: its scene fills the screen, the mentor stands in it and talks.
// Tap the bubble for the next line; the face in the bubble follows the line's mood.
import { useState, type CSSProperties } from "react";
import { motion, useReducedMotion } from "motion/react";
import { asset } from "@/content/assets";
import type { Mentor } from "@/content/mentors";
import { playerSpot, type Stage } from "@/content/stages";
import { FIGURE_FEET, type PlayerLook } from "@/content/playerLook";
import { PlayerFigure } from "@/components/PlayerFigure";
import { WORLD_FIXES } from "@/content/worldFixes";

/** Owner to pick (2026-12-10): the world stage as a rounded card (true) or full-bleed on phones (false). */
const STAGE_AS_CARD = true;

/** How many of a world's broken spots are fixed: one more each time a share of the story missions
 *  is cleared, and the last one (the landmark) when the mastery is passed. */
export function fixedSpots(worldId: string, cleared: number, total: number, mastered: boolean) {
  const n = WORLD_FIXES[worldId]?.spots.length ?? 0;
  if (mastered) return n;
  return total > 0 ? Math.min(n - 1, Math.floor((cleared / total) * (n - 1))) : 0;
}

/** `talk` replaces the stage's own lines (e.g. the mentor's grateful lines once their villain is caught, content/story.ts). */
export function WorldStage({ stage, mentor, eyebrow, title, worldId, fixed = 0, look, talk: talkIn }: { stage: Stage; mentor: Mentor; eyebrow: string; title: string; worldId?: string; fixed?: number; look?: PlayerLook; talk?: Stage["talk"] }) {
  const talk = talkIn ?? stage.talk;
  const [i, setI] = useState(0);
  const reduce = useReducedMotion();
  // The restored scene, with each spot the player hasn't fixed yet laid over it in its broken look.
  const fixes = worldId ? WORLD_FIXES[worldId] : undefined;
  const scene = fixes?.restored ?? asset(stage.scene).file;
  const broken = fixes ? fixes.spots.slice(fixed).flat() : [];
  const art = asset(mentor.art);
  const say = talk[i];
  const last = i === talk.length - 1;
  const vars = {
    "--o": `${stage.outline}px`,
    "--tint": stage.tint,
    "--h": `${stage.height * 100}%`,
    "--h-phone": `${stage.heightPhone * 100}%`,
    "--floor": `${stage.floor * 100}%`,
    "--x": `${stage.x * 100}%`,
    "--x-phone": `${(stage.xPhone + (look ? playerSpot(stage).mentorShiftPhone : 0)) * 100}%`,
  } as CSSProperties;
  // The player a step behind, facing the mentor. Their canvas has a little room under the feet.
  const spot = playerSpot(stage);
  const me = {
    "--p-right": `${spot.right * 100}%`,
    "--p-right-phone": `${spot.rightPhone * 100}%`,
    "--p-h": `${stage.height * spot.scale * (1 + FIGURE_FEET) * 100}%`,
    "--p-h-phone": `${stage.heightPhone * spot.scale * (1 + FIGURE_FEET) * 100}%`,
    "--p-floor": `${(stage.floor + spot.lift - stage.height * spot.scale * FIGURE_FEET) * 100}%`,
    "--p-floor-phone": `${(stage.floor + spot.lift - stage.heightPhone * spot.scale * FIGURE_FEET) * 100}%`,
  } as CSSProperties;
  const [fx, fy] = stage.focus.split(" ");
  const plate = { left: fx, top: fy, transform: `translate(-${fx}, -${fy})` } as CSSProperties;
  const mask = art.file ? { WebkitMaskImage: `url(${art.file})`, maskImage: `url(${art.file})` } : {};

  return (
    <section className={`stage stage--light-${stage.light}${STAGE_AS_CARD ? " stage--card" : ""}${look ? " stage--with-player" : ""}`} style={vars} aria-label={`${title}, ${mentor.name}'s world`}>
      {/* The scene sits slightly out of focus behind the mentor, so they read first. */}
      <div className="stage__scene" aria-hidden>
        {scene && (
          <div className="stage__plate" style={plate}>
            <img src={scene} alt="" />
            {broken.map((b) => (
              <img key={b.file} src={b.file} alt="" className="stage__broken" style={{ left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%` }} />
            ))}
          </div>
        )}
      </div>
      <div className="stage__title">
        <p className="stage__eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
      </div>

      {look && (
        <div className="stage__player" style={me}>
          <span className="stage__shadow stage__shadow--player" aria-hidden />
          <PlayerFigure look={look} className={`stage__player-fig${spot.flip ? " is-flipped" : ""}`} />
        </div>
      )}

      {art.file && (
        <motion.div
          className="stage__mentor"
          style={{ aspectRatio: String(art.ratio) }}
          animate={reduce ? undefined : { y: [0, -4, 0] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
        >
          {/* Cast shadow: his own silhouette laid on the floor, away from the light. */}
          <span className="stage__cast" style={mask} aria-hidden />
          <span className="stage__shadow" aria-hidden />
          <img src={art.file} alt={`${mentor.name}, ${mentor.role.toLowerCase()}`} className="stage__art" />
          {/* The scene's light on him: colour wash, shade on the far side, darker feet. */}
          <span className="stage__tint" style={mask} aria-hidden />
          <span className="stage__shade" style={mask} aria-hidden />
        </motion.div>
      )}

      <button type="button" className="stage__bubble" onClick={() => setI(last ? 0 : i + 1)} aria-live="polite">
        <span className="stage__say">
          <b>{mentor.name}</b>
          {say.line}
        </span>
        <span className="stage__next">{last ? "Again" : "Tap"} ▸</span>
      </button>
    </section>
  );
}
