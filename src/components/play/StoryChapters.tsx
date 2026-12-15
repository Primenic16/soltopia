"use client";
// The Story screen (owner 2026-12-14: "can we have a story section to explain the game?"): six short chapters you
// swipe through, each one scene made from art already in the game plus a sentence or two (content/story.ts
// STORY_CHAPTERS, from docs/STORY.md). Reached from Home, Sollie's screen and the case notebook, and shown once right
// after onboarding (skippable). The Masked Council stays a mystery: only the gold mask and a question mark.
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "motion/react";
import { STORY_CHAPTERS } from "@/content/story";
import { villain } from "@/content/villains";
import { GoldMask } from "./GoldMask";
import { VolumeControl } from "@/components/ui";
import { Silhouette, VillainFigure } from "./RugMountain";

/** Set when onboarding finishes; the story then shows once and clears it (PlayShell). Existing players never see it
 *  pop up on their own; they find it on Home. */
export const STORY_FIRST_KEY = "soltopia.story.first";

const img = (src: string, className: string) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img className={className} src={src} alt="" aria-hidden draggable={false} />
);

function Fig({ id, className }: { id: Parameters<typeof villain>[0]; className: string }) {
  const v = villain(id);
  return v ? <VillainFigure v={v} className={className} /> : null;
}

/** One scene per chapter. Flat art, no blur. */
const SCENES: Record<string, () => ReactNode> = {
  beach: () => (
    <>
      {img("/art/flat/worlds/wallets-safety/restored.webp", "story__bg")}
      {img("/art/flat/sollie/idle.webp", "story__fig story__fig--right")}
    </>
  ),
  raid: () => (
    <>
      {img("/art/flat/worlds/crypto-basics/restored.webp", "story__bg is-night")}
      <span className="story__raiders" aria-hidden>
        {[0, 1, 2].map((k) => (
          <Silhouette key={k} label="" />
        ))}
      </span>
      <span className="story__wallet" aria-hidden>0.00</span>
      <span className="story__mask" aria-hidden>
        <GoldMask size={64} />
      </span>
    </>
  ),
  mentors: () => (
    <>
      {img("/art/flat/arena/arena_norings.webp", "story__bg")}
      <span className="story__row" aria-hidden>
        {["ellie", "ali", "kim"].map((m) => (
          <span key={m} className="story__mentor">
            {img(`/art/flat/mentors/${m}/hello.webp`, "story__mentor-art")}
          </span>
        ))}
      </span>
    </>
  ),
  mountain: () => (
    <div className="story__mountain">
      <span className="story__peak" aria-hidden />
      <span className="story__row" aria-hidden>
        <Fig id="nocoin" className="story__villain" />
        <Fig id="rug-rascal" className="story__villain story__villain--mid" />
        <Fig id="stable-wizard" className="story__villain" />
      </span>
    </div>
  ),
  summit: () => (
    <div className="story__summit">
      <span className="story__row" aria-hidden>
        <Fig id="syndicate" className="story__villain story__villain--big" />
      </span>
      <span className="story__mask story__mask--big" aria-hidden>
        <GoldMask size={84} />
        <b>?</b>
      </span>
    </div>
  ),
  play: () => (
    <ol className="story__steps">
      <li className="story__step story__step--learn">
        <span className="story__step-stage">{img("/art/flat/sollie/hint.webp", "story__step-art")}</span>
        <b>Learn</b>
        <small>Missions with Sollie</small>
      </li>
      <li className="story__step story__step--fight">
        <span className="story__step-stage">{img("/art/flat/mentors/ali/hello.webp", "story__step-art")}</span>
        <b>Fight</b>
        <small>Beat the mentors</small>
      </li>
      <li className="story__step story__step--climb">
        <span className="story__step-stage">
          <Fig id="rug-rascal" className="story__step-art" />
        </span>
        <b>Climb</b>
        <small>Catch the raiders</small>
      </li>
    </ol>
  ),
};

/** The six chapters. `onDone` (first run after onboarding): Skip and the last button close it. Without it (the
 *  /play/story page), the last button goes to the map. */
export function StoryChapters({ onDone }: { onDone?: () => void }) {
  const track = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const reduce = useReducedMotion();
  const last = i === STORY_CHAPTERS.length - 1;
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const onScroll = () => setI(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);
  const go = (n: number) => {
    const el = track.current;
    if (el) el.scrollTo({ left: n * el.clientWidth, behavior: reduce ? "auto" : "smooth" });
  };
  return (
    <section className="story" aria-roledescription="carousel" aria-label="The story of Soltopia">
      <header className="story__head">
        <p className="sx-eyebrow">The story · {i + 1} of {STORY_CHAPTERS.length}</p>
        <span className="story__tools">
          <VolumeControl />
          {onDone && (
            <button type="button" className="story__skip" onClick={onDone}>
              Skip
            </button>
          )}
        </span>
      </header>
      <div className="story__track" ref={track} tabIndex={0} aria-label="Chapters. Swipe or use the buttons.">
        {STORY_CHAPTERS.map((c, k) => (
          <article key={c.id} className="story__slide" aria-roledescription="slide" aria-label={`Chapter ${k + 1} of ${STORY_CHAPTERS.length}: ${c.title}`} aria-hidden={k !== i}>
            <div className={`story__pic story__pic--${c.id}`}>{SCENES[c.id]?.()}</div>
            <h2 className="story__title">
              <span>{k + 1}</span> {c.title}
            </h2>
            <p className="story__text">{c.text}</p>
          </article>
        ))}
      </div>
      <div className="story__foot">
        <span className="story__dots">
          {STORY_CHAPTERS.map((c, k) => (
            <button key={c.id} type="button" className={k === i ? "is-on" : ""} aria-label={`Go to chapter ${k + 1}: ${c.title}`} aria-current={k === i ? "step" : undefined} onClick={() => go(k)} />
          ))}
        </span>
        <span className="story__btns">
          {i > 0 && (
            <button type="button" className="ui-btn ui-btn--ghost story__back" onClick={() => go(i - 1)} aria-label="Previous chapter">
              Back
            </button>
          )}
          {!last ? (
            <button type="button" className="ui-btn ui-btn--mint" onClick={() => go(i + 1)}>
              Next
            </button>
          ) : onDone ? (
            <button type="button" className="ui-btn ui-btn--mint" onClick={onDone}>
              Let&apos;s play
            </button>
          ) : (
            <Link href="/play/map" className="ui-btn ui-btn--mint">
              Let&apos;s play
            </Link>
          )}
        </span>
      </div>
    </section>
  );
}
