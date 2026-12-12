"use client";
// Character animation: a face that pops in and swaps expression with the moment
// (hello, thinking, right, wrong, proud), plus a small pop-in wrapper.
// Uses Motion (MIT). The phone's "reduce motion" setting turns all of it into plain fades.
import type { ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion, type TargetAndTransition, type Transition } from "motion/react";
import { ArtSlot } from "@/components/ui";
import type { Mood } from "@/content/mentors";

/** Anyone who reacts on screen: a world mentor or the rival. `quips` are their short bubble lines.
 * `live` (the rival) swaps picture and line as the run goes: warmer on a right-answer streak, cooler after misses. */
export type Reactor = {
  name: string;
  moods: Record<Mood, string>;
  quips?: Partial<Record<Mood, string>>;
  live?: (s: { streak: number; misses: number }) => { name: string; moods: Record<Mood, string>; quips?: Partial<Record<Mood, string>> };
};

/** Placeholder bubble lines until ChatGPT writes each mentor's voice. Encouraging, never advice. */
const DEFAULT_QUIPS: Record<Mood, string> = {
  hello: "Let's go!",
  think: "Take your time.",
  cheer: "Nice one!",
  wrong: "Not this one. Read why below.",
  proud: "Proud of you!",
};

const MOOD_WORD: Record<Mood, string> = { hello: "says hello", think: "is thinking", cheer: "is cheering", wrong: "reacts", proud: "is proud of you" };

/** How the face keeps moving after it lands: a happy bounce, a shake on a miss, a slow sway while thinking. */
function idle(mood: Mood): { animate: TargetAndTransition; transition: Transition } {
  switch (mood) {
    case "cheer":
    case "proud":
      return { animate: { y: [0, -8, 0] }, transition: { duration: 0.9, repeat: Infinity, repeatDelay: 0.6, ease: "easeInOut" } };
    case "wrong":
      return { animate: { x: [0, -6, 6, -4, 4, 0] }, transition: { duration: 0.45, ease: "easeInOut" } };
    case "think":
      return { animate: { rotate: [0, -2, 0, 2, 0] }, transition: { duration: 3.2, repeat: Infinity, ease: "easeInOut" } };
    default:
      return { animate: { y: [0, -3, 0] }, transition: { duration: 2.4, repeat: Infinity, ease: "easeInOut" } };
  }
}

export function MoodFace({ who, mood, className = "" }: { who: Reactor; mood: Mood; className?: string }) {
  const reduce = useReducedMotion();
  const id = who.moods[mood];
  const loop = idle(mood);
  return (
    <div className={`mood ${className}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={`${mood}-${id}`}
          className="mood__inner"
          initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.55, y: 14, rotate: -6 }}
          animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
          transition={reduce ? { duration: 0.15 } : { type: "spring", stiffness: 420, damping: 17 }}
        >
          <motion.div animate={reduce ? undefined : loop.animate} transition={loop.transition}>
            <ArtSlot id={id} alt={`${who.name} ${MOOD_WORD[mood]}`} />
          </motion.div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/** Pops its children in once, optionally after a delay (seconds). */
export function PopIn({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6, y: 16 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={reduce ? { duration: 0.15, delay } : { type: "spring", stiffness: 380, damping: 18, delay }}
    >
      {children}
    </motion.div>
  );
}

/** The reacting face with a comic speech bubble beside it: "Ali: Take your time." */
export function ReactBubble({ who, mood }: { who: Reactor; mood: Mood }) {
  const line = who.quips?.[mood] ?? DEFAULT_QUIPS[mood];
  return (
    <div className="react-bubble">
      <MoodFace who={who} mood={mood} className="react-bubble__face" />
      <p className="react-bubble__say" aria-live="polite">
        <b>{who.name}:</b> {line}
      </p>
    </div>
  );
}
