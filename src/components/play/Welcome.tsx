"use client";
// The start screen (owner, 2026-12-11: "design that starting screen, with a beautiful animation with
// the logo"). The locked logo springs in, then floats with a light sweeping across it while splash
// drops pop off its wave. The locked page waves rise in at full colour, Sollie hops in and waves, and
// the swipe button slides up. Reduced motion: everything is simply there, nothing moves.
import { motion, useReducedMotion } from "motion/react";
import { asset } from "@/content/assets";
import { ONBOARDING_COPY } from "@/content/onboarding";
import { SwipeButton } from "@/components/ui/kit";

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
  const reduce = useReducedMotion();
  const sollie = asset("sollie.idle").file;
  const spring = { type: "spring" as const, stiffness: 170, damping: 13 };
  return (
    <section className="welcome2" aria-label="Welcome">
      <motion.img
        className="welcome2__waves welcome2__waves--top"
        src="/art/bg/waves_v1_top.webp"
        alt=""
        aria-hidden
        initial={reduce ? false : { y: "-100%" }}
        animate={{ y: 0 }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      />
      <motion.img
        className="welcome2__waves welcome2__waves--bottom"
        src="/art/bg/waves_v1_bottom.webp"
        alt=""
        aria-hidden
        initial={reduce ? false : { y: "100%" }}
        animate={{ y: 0 }}
        transition={{ duration: 1, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
      />

      <h1 className="welcome2__title">
        <span className="sr-only">Welcome to Soltopia</span>
        <motion.span
          className="welcome2__logo"
          initial={reduce ? false : { scale: 0.4, rotate: -10, opacity: 0, y: 30 }}
          animate={{ scale: 1, rotate: 0, opacity: 1, y: 0 }}
          transition={{ ...spring, delay: 0.35 }}
        >
          <motion.span
            className="welcome2__float"
            animate={reduce ? undefined : { y: [0, -8, 0], rotate: [0, -1.2, 0, 1.2, 0] }}
            transition={reduce ? undefined : { duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1.4 }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo.webp" alt="" width={1200} height={731} />
            {!reduce && <span className="welcome2__shine" aria-hidden />}
            {!reduce &&
              DROPS.map((d, i) => (
                <motion.span
                  key={i}
                  className="welcome2__drop"
                  style={{ left: `${d.x}%`, top: `${d.y}%` }}
                  initial={{ opacity: 0, x: 0, y: 0, scale: 0.4, rotate: d.r }}
                  animate={{ opacity: [0, 1, 1, 0], x: [0, d.dx * 0.6, d.dx], y: [0, d.dy, d.dy + 30], scale: [0.4, 1, 0.8] }}
                  transition={{ duration: 1.6, delay: 1.6 + d.d, repeat: Infinity, repeatDelay: 2.4, ease: "easeOut" }}
                >
                  <Drop fill={i === 1 ? "#2fd8a8" : "#19b3f0"} />
                </motion.span>
              ))}
          </motion.span>
        </motion.span>
      </h1>

      <motion.p
        className="welcome2__tag"
        initial={reduce ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.9 }}
      >
        Learn crypto on an island where everyone pays in it. Sollie will guide you, and roast you.
      </motion.p>

      <motion.div
        className="welcome2__sollie"
        initial={reduce ? false : { y: 160, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ ...spring, delay: 1.05 }}
      >
        <motion.img
          src={sollie}
          alt="Sollie the dodo, waving"
          animate={reduce ? undefined : { rotate: [0, -3, 0, 3, 0], y: [0, -4, 0] }}
          transition={reduce ? undefined : { duration: 2.6, repeat: Infinity, ease: "easeInOut", delay: 2 }}
          style={{ transformOrigin: "50% 100%" }}
        />
      </motion.div>

      <motion.div
        className="welcome2__go"
        initial={reduce ? false : { y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.45, delay: 1.35 }}
      >
        <SwipeButton icon={<img src={sollie} alt="" />} onClick={onStart}>
          Get started
        </SwipeButton>
        <p className="onboard__note">{ONBOARDING_COPY.done}</p>
      </motion.div>
    </section>
  );
}
