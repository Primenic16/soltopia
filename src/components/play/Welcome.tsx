"use client";
// The start screen (owner, 2026-12-11: "design that starting screen, with a beautiful animation with
// the logo"). The locked logo springs in, then floats with a light sweeping across it while splash
// drops pop off its wave. The locked page waves rise in at full colour, Sollie hops in and waves, and
// the swipe button slides up. Reduced motion: everything is simply there, nothing moves.
import { motion, useReducedMotion } from "motion/react";
import { ONBOARDING_COPY } from "@/content/onboarding";

const DROPS = [
  { x: 84, y: 12, dx: 26, dy: -34, r: 18, d: 0 },
  { x: 90, y: 22, dx: 40, dy: -14, r: 40, d: 0.25 },
  { x: 78, y: 8, dx: 8, dy: -42, r: -6, d: 0.5 },
];

function Drop({ fill }: { fill: string }) {
  return (
    <svg viewBox="-10 -14 20 24" aria-hidden>
      <path d="M0 -11 C5 -4 8 1 8 5 a8 8 0 0 1 -16 0 c0 -4 3 -9 8 -16z" fill={fill} />
    </svg>
  );
}

export function Welcome({ onStart }: { onStart: () => void }) {
  // Owner, 2026-12-11: "starting screen should only be soltopia logo in front of purple background".
  // Just the logo on purple (springs in, floats, splash drops), and the button to begin.
  const reduce = useReducedMotion();
  const spring = { type: "spring" as const, stiffness: 170, damping: 13 };
  return (
    <section className="welcome3" aria-label="Welcome">
      <h1 className="welcome3__title">
        <span className="sr-only">Welcome to Soltopia</span>
        <motion.span
          className="welcome2__logo"
          initial={reduce ? false : { scale: 0.4, rotate: -10, opacity: 0, y: 30 }}
          animate={{ scale: 1, rotate: 0, opacity: 1, y: 0 }}
          transition={{ ...spring, delay: 0.2 }}
        >
          <motion.span
            className="welcome2__float"
            animate={reduce ? undefined : { y: [0, -8, 0], rotate: [0, -1.2, 0, 1.2, 0] }}
            transition={reduce ? undefined : { duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1.2 }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo.webp" alt="" width={1200} height={751} />
            {!reduce &&
              DROPS.map((d, i) => (
                <motion.span
                  key={i}
                  className="welcome2__drop"
                  style={{ left: `${d.x}%`, top: `${d.y}%` }}
                  initial={{ opacity: 0, x: 0, y: 0, scale: 0.4, rotate: d.r }}
                  animate={{ opacity: [0, 1, 1, 0], x: [0, d.dx * 0.6, d.dx], y: [0, d.dy, d.dy + 30], scale: [0.4, 1, 0.8] }}
                  transition={{ duration: 1.6, delay: 1.4 + d.d, repeat: Infinity, repeatDelay: 2.4, ease: "easeOut" }}
                >
                  <Drop fill={i === 1 ? "#2fd8a8" : "#19b3f0"} />
                </motion.span>
              ))}
          </motion.span>
        </motion.span>
      </h1>
      <motion.div
        className="welcome3__go"
        initial={reduce ? false : { y: 30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.45, delay: 1 }}
      >
        <button type="button" className="welcome3__btn" onClick={onStart}>
          Get started
        </button>
        <p className="welcome3__note">{ONBOARDING_COPY.done}</p>
      </motion.div>
    </section>
  );
}
