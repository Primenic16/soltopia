"use client";
// The world as a stage: its scene fills the screen, the mentor stands in it and talks.
// Tap the bubble for the next line; the face in the bubble follows the line's mood.
import { useState, type CSSProperties } from "react";
import { motion, useReducedMotion } from "motion/react";
import { asset } from "@/content/assets";
import type { Mentor } from "@/content/mentors";
import type { Stage } from "@/content/stages";

/** Owner to pick (2026-12-10): the world stage as a rounded card (true) or full-bleed on phones (false). */
const STAGE_AS_CARD = true;

export function WorldStage({ stage, mentor, eyebrow, title }: { stage: Stage; mentor: Mentor; eyebrow: string; title: string }) {
  const [i, setI] = useState(0);
  const reduce = useReducedMotion();
  const scene = asset(stage.scene).file;
  const art = asset(mentor.art);
  const say = stage.talk[i];
  const last = i === stage.talk.length - 1;
  const vars = {
    "--o": `${stage.outline}px`,
    "--tint": stage.tint,
    "--h": `${stage.height * 100}%`,
    "--h-phone": `${stage.heightPhone * 100}%`,
    "--floor": `${stage.floor * 100}%`,
    "--x": `${stage.x * 100}%`,
    "--x-phone": `${stage.xPhone * 100}%`,
  } as CSSProperties;
  const backdrop = { backgroundImage: scene ? `url(${scene})` : undefined, backgroundPosition: stage.focus } as CSSProperties;
  const mask = art.file ? { WebkitMaskImage: `url(${art.file})`, maskImage: `url(${art.file})` } : {};

  return (
    <section className={`stage stage--light-${stage.light}${STAGE_AS_CARD ? " stage--card" : ""}`} style={vars} aria-label={`${title}, ${mentor.name}'s world`}>
      {/* The scene sits slightly out of focus behind the mentor, so they read first. */}
      <div className="stage__scene" style={backdrop} aria-hidden />
      <div className="stage__title">
        <p className="stage__eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
      </div>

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
