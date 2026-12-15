"use client";
// Moment cards (owner 2026-12-14): after a big moment, a small popup offers to share it on X (tags the maker,
// names Soltopia, links the game). Skippable, one at a time, once per moment, small ones on a cooldown.
// The popup shows a share card made for the moment (lib/shareCard.ts) that the player can copy, save, or
// (on phones) attach straight into the X post through the share sheet.
// Rules and wording: lib/moments.ts. Screens call celebrate() right after they record a result; PlayShell
// mounts <MomentHost /> on every play screen. Sharing pays the usual once-a-day reward and nothing more.
import "./momentCard.css";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ACHIEVEMENTS } from "@/content/achievements";
import { asset } from "@/content/assets";
import { charArt, charOf } from "@/content/players";
import { lookOf } from "@/content/playerLook";
import { detectMoments, pickMoment, postText, type Moment } from "@/lib/moments";
import type { CampaignIndex } from "@/lib/campaign/types";
import { worldComplete } from "@/lib/campaign/unlocks";
import type { ProgressionState } from "@/lib/progression";
import { progression } from "@/lib/progressionStore";
import { momentPath, siteUrl } from "@/lib/share";
import { drawCard, type CardInput } from "@/lib/shareCard";
import { readTopia } from "@/lib/topia";
import { ShareOnX, canShareFile } from "./ShareOnX";

const SEEN_KEY = "soltopia.moments.seen";
const LAST_KEY = "soltopia.moments.last";

type Shown = { m: Moment; card: CardInput; path: string };
let current: Shown | null = null;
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

const artFile = (a: Moment["art"]) => ("src" in a ? a.src : (asset(a.slot).file ?? null));

/** What the share card shows, from the save as it is now. `worlds` = worlds cleared, when the screen knows;
 * with none cleared yet, the third number is missions cleared. */
function cardFor(m: Moment, p: ProgressionState, worlds: number | null): CardInput {
  const stars = Object.values(p.missions).reduce((n, r) => n + r.stars, 0);
  const player = charArt(charOf(lookOf(p.profile)));
  const art = artFile(m.art);
  const cleared = Object.keys(p.missions).length;
  return {
    eyebrow: m.eyebrow,
    title: m.title,
    line: m.line,
    player,
    sollie: asset("sollie.levelup").file ?? null,
    // Missions and streaks already show Sollie; the others get their own art as a medal, unless it is the
    // character the player now plays as (a new islander they switched to).
    medal: m.kind === "mission" || m.kind === "streak" || art === player ? null : art,
    logo: "/brand/logo.webp",
    name: p.profile.name?.trim() || "A player",
    stats: [
      { value: String(stars), label: stars === 1 ? "star" : "stars" },
      { value: String(readTopia(p.topia).balance), label: "game $TOPIA" },
      worlds ? { value: String(worlds), label: worlds === 1 ? "world cleared" : "worlds cleared" } : { value: String(cleared), label: cleared === 1 ? "mission" : "missions" },
    ],
    host: siteUrl().replace(/^https?:\/\//, ""),
  };
}

/** Offers moments; shows the biggest new one if nothing is open and the cooldown allows. */
export function announce(moments: Moment[], worlds: number | null = null) {
  if (!moments.length) return;
  try {
    const seen = readSeen();
    const pick = pickMoment(moments, seen, Number(localStorage.getItem(LAST_KEY) ?? 0), Date.now(), current !== null);
    // Every moment counts as seen, shown or not: each one gets a single chance, so nothing piles up for later.
    localStorage.setItem(SEEN_KEY, JSON.stringify([...new Set([...seen, ...moments.map((m) => m.key)])]));
    if (!pick) return;
    localStorage.setItem(LAST_KEY, String(Date.now()));
    const p = progression.get();
    current = { m: pick, card: cardFor(pick, p, worlds), path: momentPath(pick.key, p.profile.name) };
    emit();
  } catch {
    /* storage off: no cards rather than repeated ones */
  }
}

/** Compares the save before a result with the save now and offers what changed (plus `extra`). */
export function celebrate(before: ProgressionState, campaign: CampaignIndex, extra: Moment[] = []) {
  const after = progression.get();
  announce([...detectMoments(before, after, campaign, ACHIEVEMENTS), ...extra], campaign.worlds.filter((w) => worldComplete(w, after)).length);
}

/** Mounted once per play screen. Waits a beat so the results screen shows first. */
export function MomentHost() {
  const s = useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => current,
    () => null,
  );
  const [shown, setShown] = useState<Shown | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setShown(s), s ? 900 : 0);
    return () => clearTimeout(t);
  }, [s]);
  if (!shown || shown !== s) return null;
  return (
    <MomentDialog
      key={shown.m.key}
      s={shown}
      onClose={() => {
        current = null;
        emit();
      }}
    />
  );
}

/** Copying an image needs the async Clipboard API with ClipboardItem (not in every browser). */
const canCopyImage = () => typeof ClipboardItem !== "undefined" && !!navigator.clipboard?.write;

function MomentDialog({ s, onClose }: { s: Shown; onClose: () => void }) {
  const { m, card, path } = s;
  const ref = useRef<HTMLDialogElement>(null);
  const [shared, setShared] = useState(false);
  const [png, setPng] = useState<{ blob: Blob; url: string; file: File } | null>(null);
  const [failed, setFailed] = useState(false);
  const [note, setNote] = useState("");
  const [copyOk, setCopyOk] = useState(false);
  useEffect(() => {
    // No close() on cleanup: it fires the close event (React runs effects twice in dev). Same as CharacterSheet.
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  useEffect(() => {
    let url = "";
    let live = true;
    drawCard(card)
      .then((blob) => {
        if (!live) return;
        url = URL.createObjectURL(blob);
        setPng({ blob, url, file: new File([blob], fileName(m), { type: "image/png" }) });
      })
      .catch(() => live && setFailed(true));
    setCopyOk(canCopyImage());
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [card, m]);
  const phone = canShareFile(png?.file);

  return (
    <dialog ref={ref} className={`moment moment--${m.kind} moment--card`} aria-labelledby="moment-title" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <div className="moment__card">
        {png ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={png.url} alt={`Share card: ${m.eyebrow}. ${m.title}. ${card.name} on Soltopia.`} width={1200} height={675} />
        ) : (
          <span className="moment__card-wait">{failed ? "The card couldn't be drawn. You can still share." : "Making your card…"}</span>
        )}
      </div>
      <div className="moment__body">
        <p className="moment__eyebrow">{m.eyebrow}</p>
        <h2 id="moment-title" className="moment__title">
          {m.title}
        </h2>
        {png && (
          <div className="moment__tools">
            {copyOk && (
              <button
                type="button"
                className="moment__tool"
                onClick={async () => {
                  try {
                    await navigator.clipboard.write([new ClipboardItem({ "image/png": png.blob })]);
                    setNote("Copied. Paste it into your post on X.");
                  } catch {
                    setCopyOk(false);
                    setNote("This browser can't copy images.");
                  }
                }}
              >
                Copy image
              </button>
            )}
            <a className="moment__tool" href={png.url} download={png.file.name} onClick={() => setNote("Saved. Add it to your post on X.")}>
              Save image
            </a>
          </div>
        )}
        <ShareOnX className="moment__share" text={postText(m)} path={path} file={png?.file} onShared={() => setShared(true)} />
        {png && !phone && <p className="moment__hint">{copyOk ? "Copy the image, then paste it into your post." : "Save the image, then add it to your post."}</p>}
        <p className="moment__status" aria-live="polite">
          {note}
        </p>
        <button type="button" className="moment__skip" onClick={onClose}>
          {shared ? "Close" : "Not now"}
        </button>
      </div>
    </dialog>
  );
}

const fileName = (m: Moment) => `soltopia-${m.key.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.png`;
