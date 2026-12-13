"use client";
// Rug Mountain (owner-approved story, docs/STORY.md, 2026-12-13): the raiders' hideout. One lair per world opens
// when you beat that world's mentor in the Arena; the summit opens when all six villains are caught.
// Villain art isn't made yet: a hooded silhouette stands in until a pose passes image QC (content/villains.ts).
import { SOLLIE_CASE } from "@/content/story";
import Link from "next/link";
import { useState } from "react";
import type { TopiaState } from "@/lib/topia";
import { ARENA, VILLAIN_REWARD, villainOpen, villainsBeaten } from "@/lib/arena";
import { LAIR_VILLAINS, VILLAIN_ART_READY, villain, villainArt, type TrueStory, type Villain, type VillainId, type VillainPose } from "@/content/villains";
import { MENTORS } from "@/content/mentors";
import { VillainShadow } from "./VillainShadow";
import type { BattlePose } from "@/lib/arena";

export const mountainHref = (id?: VillainId) => `/play/arena?mode=mountain${id ? `&foe=${id}` : ""}`;

/** The stand-in until the villain's own art passes QC: a masked figure in the villain's colours (VillainShadow).
 *  With no id, a nameless raider (the intro). */
export function Silhouette({ id, className, label }: { id?: VillainId; className?: string; label: string }) {
  return <VillainShadow id={id} label={label} className={`villain-sil${className ? ` ${className}` : ""}`} />;
}

const POSE: Record<BattlePose, VillainPose> = { idle: "ready", think: "think", hit: "hit", cheer: "win", ko: "ko", win: "win" };

/** The villain at a pose: their art once it passed QC, else the silhouette. */
export function VillainFigure({ v, pose = "idle", className }: { v: Villain; pose?: BattlePose; className?: string }) {
  const p = POSE[pose];
  const ready = VILLAIN_ART_READY[v.id] ?? [];
  const file = ready.includes(p) ? villainArt(v.id, p) : ready.includes("ready") ? villainArt(v.id, "ready") : null;
  // A listed file that fails to load (missing from the deploy) falls back to the silhouette.
  const [broken, setBroken] = useState<string | null>(null);
  if (file && broken !== file)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={file} alt={v.name} className={className} data-pose={pose} draggable={false} onError={() => setBroken(file)} />;
  return (
    <span className={`villain-fig ${className ?? ""}`} data-pose={pose}>
      <Silhouette id={v.id} label={`${v.name} (art coming)`} />
    </span>
  );
}

/** Who opens a villain's fight, in a few words. */
export function opener(v: Villain): string {
  if (v.kind === "lair") return `Beat ${MENTORS[v.world ?? ""]?.name ?? "the mentor"}`;
  if (v.kind === "gate") return "Catch all six";
  return "Beat the Syndicate";
}

type Status = "locked" | "open" | "caught";
export const villainStatus = (t: TopiaState, v: Villain): Status => (villainsBeaten(t).includes(v.id) ? "caught" : villainOpen(t, v.id) ? "open" : "locked");

/** Rug Mountain on the Map, right under the Arena banner: the summit on top, the six lairs below. */
export function MountainCard({ topia }: { topia: TopiaState }) {
  const caught = LAIR_VILLAINS.filter((v) => villainsBeaten(topia).includes(v.id)).length;
  // The summit tile shows the fortress fight you're on: the Syndicate (the gate), then The Masked Council.
  const summit = villain(villainsBeaten(topia).includes("syndicate") ? "mastermind" : "syndicate")!;
  return (
    <section className="mountain" aria-labelledby="mountain-h">
      <header className="mountain__head">
        <span className="mountain__tag">Rug Mountain</span>
        <h2 id="mountain-h">The raiders&apos; hideout</h2>
        <p>{caught === 0 ? `Sollie: “${SOLLIE_CASE.mountainLocked}”` : `${caught} of ${LAIR_VILLAINS.length} raiders caught.`}</p>
      </header>
      <ol className="mountain__lairs">
        {[summit, ...LAIR_VILLAINS].map((v) => (
          <li key={v.id} className={v.kind !== "lair" ? "mountain__summit" : undefined}>
            <LairTile v={v} status={villainStatus(topia, v)} />
          </li>
        ))}
      </ol>
      <Link className="mountain__all" href={mountainHref()}>
        All lairs and true stories
      </Link>
    </section>
  );
}

function LairTile({ v, status }: { v: Villain; status: Status }) {
  const body = (
    <>
      <VillainFigure v={v} className="lair-tile__fig" />
      <b>{v.name}</b>
      <span className="lair-tile__chip">
        {status === "locked" ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/art/flat/ui/lock.webp" alt="" width={14} height={14} /> {opener(v)}
          </>
        ) : status === "caught" ? (
          "Caught ✓"
        ) : (
          "Fight"
        )}
      </span>
    </>
  );
  const cls = `lair-tile is-${status}${v.kind !== "lair" ? " lair-tile--summit" : ""}`;
  return status === "locked" ? (
    <div className={cls} aria-label={`${v.name}: locked. ${opener(v)} to open.`}>
      {body}
    </div>
  ) : (
    <Link className={cls} href={mountainHref(v.id)} aria-label={`${v.name}: ${status === "caught" ? "caught, fight again" : "fight"}`}>
      {body}
    </Link>
  );
}

/** The Arena's Rug Mountain mode: every lair with its trick, its prize and, once caught, its True Story. */
export function MountainList({ topia, onFight }: { topia: TopiaState; onFight: (id: VillainId) => void }) {
  const list = [...LAIR_VILLAINS, villain("syndicate")!, villain("mastermind")!];
  return (
    <ul className="lairs">
      {list.map((v, k) => {
        const status = villainStatus(topia, v);
        const prize = VILLAIN_REWARD[v.kind];
        return (
          <li key={v.id} className={`lair is-${status}${v.kind !== "lair" ? " lair--boss" : ""}`}>
            <div className="lair__row">
              <VillainFigure v={v} className="lair__fig" />
              <div className="lair__text">
                <span className="lair__where">{v.kind === "lair" ? `World ${k + 1} · ${MENTORS[v.world ?? ""]?.name}'s world` : v.kind === "gate" ? "The summit · fortress gate" : "The summit · top chamber"}</span>
                <b>{v.name}</b>
                <span>{v.trick}</span>
                <span className="lair__prize">
                  {status === "locked" ? `${opener(v)} to open this fight` : status === "caught" ? `Caught · rematch win +${ARENA.rematchWin} $TOPIA` : `First win: +${prize.toLocaleString("en-US")} $TOPIA${v.kind === "boss" ? ", and the ending" : ", stolen $TOPIA returned"}`}
                </span>
              </div>
              {status !== "locked" && (
                <button type="button" className={`ui-btn ${status === "caught" ? "ui-btn--ghost" : "ui-btn--sun"}`} onClick={() => onFight(v.id)}>
                  {status === "caught" ? "Rematch" : "Fight"}
                </button>
              )}
            </div>
            {status === "caught" && v.story && (
              <details className="lair__story">
                <summary>Read the true story</summary>
                <TrueStoryCard v={v} story={v.story} />
              </details>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** After a villain is caught: the real case behind them. Facts and dates only, each with sources (docs/STORY.md). */
export function TrueStoryCard({ v, story }: { v: Villain; story: TrueStory }) {
  return (
    <article className="truestory" aria-labelledby={`ts-${v.id}`}>
      <p className="truestory__tag">True story</p>
      <h3 id={`ts-${v.id}`}>{story.title}</h3>
      {story.text.map((t) => (
        <p key={t}>{t}</p>
      ))}
      <p className="truestory__note">{v.name} is made up. This case is real.</p>
      <h4>Sources</h4>
      <ul className="truestory__sources">
        {story.sources.map((s) => (
          <li key={s.url}>
            <a href={s.url} target="_blank" rel="noopener noreferrer">
              {s.label}
            </a>
          </li>
        ))}
      </ul>
    </article>
  );
}

// ---------- Mentor homes (docs/STORY.md): wrecked by the raiders until that world's villain is caught ----------
// The worlds themselves are whole (owner). Art slot for the designer: public/art/flat/homes/<world>/<wrecked|restored>.webp,
// listed in HOMES_READY after image QC. Until then the world's scene stands in, with the old broken-world patches
// laid over it while the home is wrecked (STORY.md: the broken art can be reused for the wrecked homes).
export const HOMES_READY: string[] = [];
const homeArt = (world: string, state: "wrecked" | "restored") => `/art/flat/homes/${world}/${state}.webp`;

export function MentorHome({ world, topia, fixes }: { world: string; topia: TopiaState; fixes?: { restored: string; spots: { file: string; x: number; y: number; w: number; h: number }[][] } }) {
  const v = LAIR_VILLAINS.find((x) => x.world === world);
  const who = MENTORS[world];
  if (!v || !who) return null;
  const fixed = villainsBeaten(topia).includes(v.id);
  const open = villainOpen(topia, v.id);
  const ready = HOMES_READY.includes(world);
  const patches = !fixed && fixes ? fixes.spots.flat() : [];
  return (
    <section className={`home-card ${fixed ? "is-fixed" : "is-wrecked"}`} aria-labelledby={`home-${world}`}>
      <span className="home-card__art" aria-hidden>
        {ready ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={homeArt(world, fixed ? "restored" : "wrecked")} alt="" loading="lazy" />
        ) : fixes ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={fixes.restored} alt="" loading="lazy" />
            {patches.map((b) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={b.file} src={b.file} alt="" loading="lazy" className="home-card__broken" style={{ left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%` }} />
            ))}
          </>
        ) : null}
        <span className="home-card__state">{fixed ? "Fixed" : "Wrecked"}</span>
      </span>
      <div className="home-card__text">
        <h2 id={`home-${world}`}>{who.name}&apos;s home</h2>
        <p>
          {fixed
            ? `${v.name} is caught, and the home is fixed.`
            : open
              ? `Raiders wrecked it. ${v.name} is hiding on Rug Mountain: catch them to fix it.`
              : `Raiders wrecked it. Beat ${who.name} in the Arena, then catch ${v.name} on Rug Mountain.`}
        </p>
        <Link className="home-card__go" href={fixed || open ? mountainHref(fixed ? undefined : v.id) : "/play/arena?mode=mentors"}>
          {fixed ? "Read the true story" : open ? `Fight ${v.name}` : `Fight ${who.name}`} →
        </Link>
      </div>
    </section>
  );
}
