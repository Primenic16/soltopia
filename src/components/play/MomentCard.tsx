"use client";
// Moment cards (owner 2026-12-14): after a big moment, a small card offers to share it on X (tags the maker,
// names Soltopia, links the game). Skippable, one at a time, once per moment, small ones on a cooldown.
// Rules and wording: lib/moments.ts. Screens call celebrate() right after they record a result; PlayShell
// mounts <MomentHost /> on every play screen. Sharing pays the usual once-a-day reward and nothing more.
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ACHIEVEMENTS } from "@/content/achievements";
import { detectMoments, pickMoment, postText, type Moment } from "@/lib/moments";
import type { CampaignIndex } from "@/lib/campaign/types";
import type { ProgressionState } from "@/lib/progression";
import { progression } from "@/lib/progressionStore";
import { ArtSlot } from "@/components/ui";
import { ShareOnX } from "./ShareOnX";

const SEEN_KEY = "soltopia.moments.seen";
const LAST_KEY = "soltopia.moments.last";

let current: Moment | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

function readSeen(): Set<string> {
  try {
    const v = JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]");
    return new Set(Array.isArray(v) ? v.filter((k) => typeof k === "string") : []);
  } catch {
    return new Set();
  }
}

/** Offers moments; shows the biggest new one if nothing is open and the cooldown allows. */
export function announce(moments: Moment[]) {
  if (!moments.length) return;
  try {
    const seen = readSeen();
    const pick = pickMoment(moments, seen, Number(localStorage.getItem(LAST_KEY) ?? 0), Date.now(), current !== null);
    // Every moment counts as seen, shown or not: each one gets a single chance, so nothing piles up for later.
    localStorage.setItem(SEEN_KEY, JSON.stringify([...new Set([...seen, ...moments.map((m) => m.key)])]));
    if (!pick) return;
    localStorage.setItem(LAST_KEY, String(Date.now()));
    current = pick;
    emit();
  } catch {
    /* storage off: no cards rather than repeated ones */
  }
}

/** Compares the save before a result with the save now and offers what changed (plus `extra`). */
export function celebrate(before: ProgressionState, campaign: CampaignIndex, extra: Moment[] = []) {
  announce([...detectMoments(before, progression.get(), campaign, ACHIEVEMENTS), ...extra]);
}

/** Mounted once per play screen. Waits a beat so the results screen shows first. */
export function MomentHost() {
  const m = useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => current,
    () => null,
  );
  const [shown, setShown] = useState<Moment | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setShown(m), m ? 900 : 0);
    return () => clearTimeout(t);
  }, [m]);
  if (!shown || shown !== m) return null;
  return (
    <MomentDialog
      key={shown.key}
      m={shown}
      onClose={() => {
        current = null;
        emit();
      }}
    />
  );
}

function MomentDialog({ m, onClose }: { m: Moment; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [shared, setShared] = useState(false);
  useEffect(() => {
    // No close() on cleanup: it fires the close event (React runs effects twice in dev). Same as CharacterSheet.
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog ref={ref} className={`moment moment--${m.kind}`} aria-labelledby="moment-title" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <div className="moment__art" aria-hidden>
        {"slot" in m.art ? (
          <ArtSlot id={m.art.slot} decorative />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={m.art.src} alt="" />
        )}
      </div>
      <div className="moment__body">
        <p className="moment__eyebrow">{m.eyebrow}</p>
        <h2 id="moment-title" className="moment__title">
          {m.title}
        </h2>
        <p className="moment__line">{m.line}</p>
        <ShareOnX className="moment__share" text={postText(m)} onShared={() => setShared(true)} />
        <button type="button" className="moment__skip" onClick={onClose}>
          {shared ? "Close" : "Not now"}
        </button>
      </div>
    </dialog>
  );
}
