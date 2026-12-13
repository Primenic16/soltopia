"use client";
// The opening (owner-approved story, docs/STORY.md): 3 pictures, about 20 seconds, skippable, shown once in
// onboarding right before you pick who you play. The designer's pictures go at public/art/flat/story/intro_<1|2|3>.webp
// and are listed in INTRO_READY after image QC. Until then, approved art already in the game stands in.
import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import { Silhouette } from "./RugMountain";
import { GoldMask } from "./GoldMask";

export const INTRO_READY: number[] = [];
const introArt = (n: number) => `/art/flat/story/intro_${n}.webp`;

/** `lead`: a short scene line before the speaker's words. `mask`: Sollie holds up the gold mask (the story's clue). */
type Panel = { scene: string; figure?: string; night?: boolean; who?: string; lead?: string; mask?: true; text: string };

/** Captions follow docs/STORY.md "The opening". Sollie's line is word for word. */
const PANELS: Panel[] = [
  {
    scene: "/art/flat/worlds/crypto-basics/restored.webp",
    figure: "/art/flat/arnold/idle.webp",
    text: "Soltopia, on a sunny day. Islanders trade and laugh in the market, and Arnold the gecko reads the live market on his big screen.",
  },
  {
    scene: "/art/flat/worlds/crypto-basics/restored.webp",
    night: true,
    text: "One night, hooded raiders land. They kick in the mentors' doors, and an islander's wallet flashes 0.00. Then they flee up the mountain.",
  },
  {
    // Morning on the beach: Bernie's beach (World 2) stands in.
    scene: "/art/flat/worlds/wallets-safety/restored.webp",
    figure: "/art/flat/sollie/idle.webp",
    who: "Sollie",
    // docs/STORY.md "The opening", picture 3 (detective Sollie, owner 2026-12-13), word for word.
    lead: "Morning on the beach. You wake up in a blanket. Sollie, magnifying glass in hand, is watching over you.",
    mask: true,
    text: "You were washed up. I patched you up. Now I need a partner. They don't know your face. They leave one of these on every door.",
  },
];

/** About 20 seconds in all; reduced motion turns the auto-advance off. */
const PANEL_MS = 7000;

export function StoryIntro({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0);
  const reduce = useReducedMotion();
  const last = i === PANELS.length - 1;
  useEffect(() => {
    if (reduce || last) return;
    const id = setTimeout(() => setI((n) => n + 1), PANEL_MS);
    return () => clearTimeout(id);
  }, [i, reduce, last]);
  const p = PANELS[i];
  const ready = INTRO_READY.includes(i + 1);
  return (
    <section className="intro" aria-roledescription="story" aria-label={`The story, picture ${i + 1} of ${PANELS.length}`}>
      <button type="button" className="intro__skip" onClick={onDone}>
        Skip
      </button>
      <div className={`intro__pic${p.night && !ready ? " is-night" : ""}`} key={i}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="intro__scene" src={ready ? introArt(i + 1) : p.scene} alt="" aria-hidden />
        {!ready && p.night && (
          <span className="intro__raiders" aria-hidden>
            {[0, 1, 2].map((k) => (
              <Silhouette key={k} label="" />
            ))}
          </span>
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {!ready && p.figure && <img className="intro__figure" src={p.figure} alt="" aria-hidden />}
        {!ready && p.night && <span className="intro__wallet" aria-hidden>0.00</span>}
        {p.mask && (
          <span className="intro__mask" aria-hidden>
            <GoldMask size={72} />
          </span>
        )}
      </div>
      {p.lead && <p className="intro__lead">{p.lead}</p>}
      <p className="intro__text" aria-live="polite">
        {p.who && <b>{p.who}: </b>}
        {p.who ? `“${p.text}”` : p.text}
      </p>
      <div className="intro__foot">
        <span className="intro__dots" aria-hidden>
          {PANELS.map((_, k) => (
            <span key={k} className={k === i ? "is-on" : ""} />
          ))}
        </span>
        <button type="button" className="ui-btn ui-btn--mint intro__next" onClick={() => (last ? onDone() : setI(i + 1))}>
          {last ? "Let's go" : "Next"}
        </button>
      </div>
    </section>
  );
}
