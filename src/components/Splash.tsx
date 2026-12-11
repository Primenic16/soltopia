"use client";

import { useEffect, useState } from "react";

/**
 * Opening splash (owner, 2026-12-11): on a mint background only the official logo (logo 67) builds itself:
 * the paper waves pop in, the coin sun rises behind them, the $TOPIA coins fly out of it, then Sollie appears.
 * Plays once per browser session; tap anywhere to skip. Layers are cut from the 4K master into public/brand/splash.
 */

// Coin sprites, cut from the 1600×1001 logo: left, top, width, height in px of that frame.
const FRAME = { w: 1600, h: 1001 };
const SUN = { x: 211, y: 45, w: 501, h: 372 };
const COINS = [
  { x: 1206, y: 25, w: 208, h: 193 },
  { x: 1364, y: 171, w: 179, h: 173 },
  { x: 10, y: 283, w: 141, h: 175 },
  { x: 60, y: 164, w: 148, h: 132 },
  { x: 1037, y: 3, w: 140, h: 115 },
  { x: 1444, y: 330, w: 134, h: 126 },
];
const SUN_CX = SUN.x + SUN.w / 2;
const SUN_CY = SUN.y + SUN.h / 2;
const pct = (v: number, of: number) => `${(v / of) * 100}%`;

const TOTAL_MS = 4600;
const KEY = "soltopia-splash-seen";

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
        <div className="splash__logo" style={{ aspectRatio: `${FRAME.w} / ${FRAME.h}` }}>
          <img
            className="splash__sun"
            src="/brand/splash/coin0.webp"
            alt=""
            style={{ left: pct(SUN.x, FRAME.w), top: pct(SUN.y, FRAME.h), width: pct(SUN.w, FRAME.w) }}
          />
          {COINS.map((c, i) => {
            // Start each coin at the sun's centre, measured in the coin's own size.
            const dx = ((SUN_CX - (c.x + c.w / 2)) / c.w) * 100;
            const dy = ((SUN_CY - (c.y + c.h / 2)) / c.h) * 100;
            const spin = i % 2 ? -1 : 1;
            return (
              <img
                key={i}
                className="splash__coin"
                src={`/brand/splash/coin${i + 1}.webp`}
                alt=""
                style={{
                  left: pct(c.x, FRAME.w),
                  top: pct(c.y, FRAME.h),
                  width: pct(c.w, FRAME.w),
                  ["--dx" as string]: `${dx}%`,
                  ["--dy" as string]: `${dy}%`,
                  ["--spin" as string]: `${spin * (220 + i * 40)}deg`,
                  ["--delay" as string]: `${1150 + i * 110}ms`,
                  ["--bob" as string]: `${2.2 + (i % 3) * 0.45}s`,
                }}
              />
            );
          })}
          <img className="splash__waves" src="/brand/splash/waves.webp" alt="Soltopia" />
        </div>
        <img className="splash__sollie" src="/art/flat/sollie/levelup.webp" alt="Sollie the dodo" />
      </div>
      <p className="splash__skip">tap to skip</p>
    </div>
  );
}

/** Runs before first paint so a returning visitor in the same session never sees a flash of the splash. */
export const splashSeenScript = `try{if(sessionStorage.getItem("${KEY}"))document.documentElement.classList.add("splash-seen")}catch(e){}`;
