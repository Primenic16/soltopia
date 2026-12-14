"use client";

import { useEffect, useState } from "react";

/**
 * Opening splash (owner, 2026-12-11; redone clean 2026-12-14: "Redo this clean and make the animation").
 * The official logo 67 builds itself on purple in about 2.4s: the background fades in, the waves sweep up and
 * the letters pop onto them with a soft squash, the coin sun rises behind them, the $TOPIA coins drop in with a
 * flip and a bounce, a shine runs across the coins, a short hold, then the app. Transforms and opacity only.
 * Layers are cut from the 4K master (art/source/logo/splash_layers_4k, smooth alpha) into public/brand/splash2.
 * Plays once per browser session; tap anywhere to skip. Reduced motion: the still logo, then the app.
 */

// Layer boxes in px of the 2400×1487 logo frame (from the cut's meta.json).
const FRAME = { w: 2400, h: 1487 };
type Box = { x: number; y: number; w: number; h: number };
const SUN: Box = { x: 309, y: 59, w: 762, h: 567 };
const WAVES: Box = { x: -4, y: -4, w: 2408, h: 1494 };
const LETTERS: Box = { x: 5, y: 719, w: 2383, h: 702 };
// Small coins, in the order they land.
const COINS: (Box & { file: string })[] = [
  { file: "coin4", x: 81, y: 239, w: 228, h: 194 },
  { file: "coin5", x: 1554, y: -4, w: 217, h: 180 },
  { file: "coin3", x: 7, y: 428, w: 218, h: 258 },
  { file: "coin1", x: 1808, y: 29, w: 320, h: 297 },
  { file: "coin2", x: 2047, y: 250, w: 276, h: 257 },
  { file: "coin6", x: 2167, y: 499, w: 207, h: 186 },
];
const pct = (v: number, of: number) => `${(v / of) * 100}%`;
const place = (b: Box) => ({ left: pct(b.x, FRAME.w), top: pct(b.y, FRAME.h), width: pct(b.w, FRAME.w), height: pct(b.h, FRAME.h) });
const src = (file: string) => `/brand/splash2/${file}.webp`;

const TOTAL_MS = 2450;
const KEY = "soltopia-splash-seen";

function Shine({ box, file, delay }: { box: Box; file: string; delay: number }) {
  const mask = `url(${src(file)}) center / 100% 100% no-repeat`;
  return (
    <span
      className="splash__shine"
      aria-hidden
      style={{ ...place(box), WebkitMask: mask, mask, ["--delay" as string]: `${delay}ms` }}
    />
  );
}

export function Splash() {
  const [phase, setPhase] = useState<"play" | "leaving" | "gone">("play");

  useEffect(() => {
    if (document.documentElement.classList.contains("splash-seen")) { setPhase("gone"); return; }
    try { sessionStorage.setItem(KEY, "1"); } catch {}
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t1 = window.setTimeout(() => setPhase("leaving"), reduced ? 1600 : TOTAL_MS);
    return () => window.clearTimeout(t1);
  }, []);

  useEffect(() => {
    if (phase !== "leaving") return;
    const t = window.setTimeout(() => setPhase("gone"), 450);
    return () => window.clearTimeout(t);
  }, [phase]);

  if (phase === "gone") return null;

  return (
    <div
      className={`splash ${phase === "leaving" ? "splash--leaving" : ""}`}
      role="presentation"
      onClick={() => setPhase("leaving")}
    >
      <div className="splash__stage">
        <div className="splash__logo" style={{ aspectRatio: `${FRAME.w} / ${FRAME.h}` }} role="img" aria-label="Soltopia">
          <img className="splash__sun" src={src("coin0")} alt="" style={place(SUN)} />
          <img className="splash__waves" src={src("waves")} alt="" style={place(WAVES)} />
          {COINS.map((c, i) => (
            <img
              key={c.file}
              className="splash__coin"
              src={src(c.file)}
              alt=""
              style={{ ...place(c), ["--delay" as string]: `${720 + i * 85}ms`, ["--flip" as string]: i % 2 ? "-1" : "1" }}
            />
          ))}
          <img className="splash__letters" src={src("letters")} alt="" style={place(LETTERS)} />
          <Shine box={SUN} file="coin0" delay={1520} />
          {COINS.map((c, i) => <Shine key={c.file} box={c} file={c.file} delay={1600 + i * 40} />)}
        </div>
      </div>
      <p className="splash__skip">tap to skip</p>
    </div>
  );
}

/** Runs before first paint so a returning visitor in the same session never sees a flash of the splash. */
export const splashSeenScript = `try{if(sessionStorage.getItem("${KEY}"))document.documentElement.classList.add("splash-seen")}catch(e){}`;
