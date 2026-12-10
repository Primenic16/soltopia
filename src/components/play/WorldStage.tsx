"use client";
// The world as a stage: its scene fills the screen, the mentor stands in it and talks.
// Tap the bubble for the next line; the face in the bubble follows the line's mood.
import { useState, type CSSProperties } from "react";
import { motion, useReducedMotion } from "motion/react";
import { asset } from "@/content/assets";
import type { Mentor } from "@/content/mentors";
import type { Stage } from "@/content/stages";
import { MoodFace } from "./Motion";

export function WorldStage({ stage, mentor, eyebrow, title }: { stage: Stage; mentor: Mentor; eyebrow: string; title: string }) {
  const [i, setI] = useState(0);
  const reduce = useReducedMotion();
  const scene = asset(stage.scene).file;
  const art = asset(mentor.art);
  const say = stage.talk[i];
  const last = i === stage.talk.length - 1;
  const vars = { "--o": `${stage.outline}px`, "--tint": stage.tint, backgroundImage: scene ? `url(${scene})` : undefined, backgroundPosition: stage.focus } as CSSProperties;

  return (
    <section className="stage" style={vars} aria-label={`${title}, ${mentor.name}'s world`}>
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
          <span className="stage__shadow" aria-hidden />
          <img src={art.file} alt={`${mentor.name}, ${mentor.role.toLowerCase()}`} className="stage__art" />
          <span className="stage__tint" style={{ WebkitMaskImage: `url(${art.file})`, maskImage: `url(${art.file})` }} aria-hidden />
        </motion.div>
      )}

      <button type="button" className="stage__bubble" onClick={() => setI(last ? 0 : i + 1)} aria-live="polite">
        <MoodFace who={mentor} mood={say.mood} className="stage__face" />
        <span className="stage__say">
          <b>{mentor.name}</b>
          {say.line}
        </span>
        <span className="stage__next">{last ? "Again" : "Tap"} ▸</span>
      </button>
    </section>
  );
}
