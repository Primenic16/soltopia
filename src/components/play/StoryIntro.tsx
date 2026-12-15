"use client";
// The opening (owner-approved story, docs/STORY.md): the one short intro (owner 2026-12-14: raid, beach, Sollie,
// gold mask, go). It tells the story once, skippable, right after Welcome and before you pick who you play. The designer's pictures go at public/art/flat/story/intro_<1|2|3>.webp
// and are listed in INTRO_READY after image QC. Until then, approved art already in the game stands in.
import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import { Silhouette } from "./RugMountain";
import { GoldMask } from "./GoldMask";
import { OPENING } from "@/content/story";

export const INTRO_READY: number[] = [];
const introArt = (n: number) => `/art/flat/story/intro_${n}.webp`;

/** `pic`: which of the 3 pictures (several steps can share one). `lead`: the caption, above the speaker's words.
 *  `mask`: Sollie holds up the gold mask (the story's clue). */
type Panel = { pic: 1 | 2 | 3; scene: string; figure?: string; night?: boolean; who?: string; lead?: string; mask?: true; text: string };

// Words: content/story.ts OPENING (the lessons session's dialogue pass of docs/STORY.md). Picture 3 is Sollie on the
// beach, one speech bubble per step, the gold mask on the last.
const BEACH = { pic: 3, scene: "/art/flat/worlds/wallets-safety/restored.webp", figure: "/art/flat/sollie/idle.webp", who: "Sollie" } as const;
const PANELS: Panel[] = [
  // Raid, beach, Sollie, gold mask, go (owner 2026-12-14). The calm "before" panel with Arnold is archived.
  { pic: 2, scene: "/art/flat/worlds/crypto-basics/restored.webp", night: true, text: OPENING.captions[1] },
  // Morning on the beach: Bernie's beach (World 2) stands in.
  { ...BEACH, lead: OPENING.captions[2], text: OPENING.sollie[0] },
  { ...BEACH, who: "You", text: OPENING.you[0] },
  { ...BEACH, text: OPENING.sollie[1] },
  { ...BEACH, who: "You", text: OPENING.you[1] },
  { ...BEACH, text: OPENING.sollie[2] },
  { ...BEACH, who: "You", text: OPENING.you[2] },
  { ...BEACH, text: OPENING.sollie[3] },
  { ...BEACH, mask: true, text: OPENING.sollie[4] },
  { ...BEACH, text: OPENING.go },
];

/** About 52 seconds in all: captions stay 9 s, Sollie's short bubbles 4.5 s. Reduced motion turns the auto-advance off. */
const panelMs = (p: Panel) => (p.who ? 4500 : 9000);

export function StoryIntro({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0);
  const reduce = useReducedMotion();
  const last = i === PANELS.length - 1;
  useEffect(() => {
    if (reduce || last) return;
    const id = setTimeout(() => setI((n) => n + 1), panelMs(PANELS[i]));
    return () => clearTimeout(id);
  }, [i, reduce, last]);
  const p = PANELS[i];
  const ready = INTRO_READY.includes(p.pic);
  return (
    <section className="intro" aria-roledescription="story" aria-label={`The story, part ${i + 1} of ${PANELS.length}`}>
      <button type="button" className="intro__skip" onClick={onDone}>
        Skip
      </button>
      <div className={`intro__pic${p.night && !ready ? " is-night" : ""}`} key={p.pic}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="intro__scene" src={ready ? introArt(p.pic) : p.scene} alt="" aria-hidden />
        {!ready && p.night && (
          <span className="intro__raiders" aria-hidden>
            {[0, 1, 2].map((k) => (
              <Silhouette key={k} label="" />
            ))}
          </span>
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {!ready && p.figure && <img className="intro__figure" src={p.figure} alt="" aria-hidden />}
        {!ready && p.night && <span className="intro__wallet" aria-hidden>$0.01</span>}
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
