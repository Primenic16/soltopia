"use client";
// The island: every world in campaign.json, in order, each shown as its own flat scene.
// Broken spots stay laid over a world's scene until its missions fix them (WORLD_FIXES),
// so the map shows the island being repaired (critique 2026-12-12, #1 and #7).
// A single island illustration can replace the mosaic once that art exists.
import Link from "next/link";
import type { CampaignIndex } from "@/lib/campaign/types";
import { computeUnlocks } from "@/lib/campaign/unlocks";
import { canTakePlacement } from "@/lib/progression";
import { localDay } from "@/lib/progressionStore";
import { Hud, PlayShell } from "./PlayShell";
import { WORLD_FIXES } from "@/content/worldFixes";
import { STAGES } from "@/content/stages";
import { asset } from "@/content/assets";
import { mentorFor } from "@/content/mentors";
import { fixedSpots } from "./WorldStage";
import type { ProgressionState } from "@/lib/progression";
import type { WorldSummary } from "@/lib/campaign/types";
import { ARENA_READY, STORY_READY } from "@/lib/arena";
import { ArenaCard } from "./ArenaCard";
import { MountainCard } from "./RugMountain";
import { ScannerCard } from "./ScannerScreen";
import { readTopia } from "@/lib/topia";

/** How far one world is repaired: fixed spots out of all its spots. */
export function worldRepair(w: WorldSummary, p: ProgressionState) {
  const total = WORLD_FIXES[w.id]?.spots.length ?? 0;
  const fixed = fixedSpots(w.id, w.missions.filter((m) => p.missions[m.id]).length, w.missions.length, !!(w.mastery && p.missions[w.mastery.id]));
  return { fixed, total };
}

/** A world's scene with its unfixed spots still broken; grey while the world is locked. */
export function WorldThumb({ worldId, fixed, locked }: { worldId: string; fixed: number; locked?: boolean }) {
  const fixes = WORLD_FIXES[worldId];
  const stage = STAGES[worldId];
  const scene = fixes?.restored ?? (stage ? asset(stage.scene).file : undefined);
  if (!scene) return <span className="world-thumb is-empty" aria-hidden />;
  const broken = fixes ? fixes.spots.slice(fixed).flat() : [];
  return (
    <span className={`world-thumb${locked ? " is-locked" : ""}`} aria-hidden>
      <img src={scene} alt="" loading="lazy" />
      {broken.map((b) => (
        <img key={b.file} src={b.file} alt="" loading="lazy" className="world-thumb__broken" style={{ left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%` }} />
      ))}
    </span>
  );
}

export const missionHref = (world: string, id: string) => `/play/${world}/${id}`;

export function CampaignMap({ campaign }: { campaign: CampaignIndex }) {
  return (
    <PlayShell tone="twilight" tab="adventure">
      {(p) => {
        const u = computeUnlocks(campaign, p);
        // Players who said they aren't brand new get offered the skip test of the world they're on.
        const current = campaign.worlds.find((w) => u.worlds[w.id] === "open");
        const offerSkip = p.profile.level && p.profile.level !== "new" && current?.mastery && canTakePlacement(p, current.id, localDay()) && !current.missions.some((m) => p.missions[m.id]);
        return (
          <>
            <Hud p={p} campaign={campaign} />
            <section className="territory">
              {/* The Arena: a landmark, not a 7th world. A wide banner above the worlds, so nobody scrolls past them to find it (owner 2026-12-13). */}
              {ARENA_READY && <ArenaCard campaign={campaign} p={p} where="map" />}
              {/* Arnold's Big Screen: the contract-address checker (owner 2026-12-14; replaces ArnoldBillboard). */}
              <ScannerCard />
              {/* Rug Mountain (docs/STORY.md): the raiders' lairs, right under the Arena that opens them. */}
              {ARENA_READY && <MountainCard topia={readTopia(p.topia)} />}
              <p className="territory__eyebrow">{campaign.title}</p>
              <h1 className="territory__title">The island</h1>
              <p className="territory__blurb">
                {STORY_READY
                  ? "Six worlds, six mentors. Train in each world's missions, beat its mentor in the Arena, then catch the raider who wrecked their home."
                  : "Soltopia's six worlds are broken. Every mission you clear fixes a piece of its world, and each mentor's CoinGecko Challenge restores the last one."}
              </p>
              {u.next && (
                <Link className="ui-btn ui-btn--mint ui-btn--big" href={missionHref(u.next.world, u.next.id)}>
                  {Object.keys(p.missions).length ? "Continue" : "Start"}: {u.next.title}
                </Link>
              )}
              {offerSkip && current && (
                <div className="skip">
                  <p>
                    <b>You said you&apos;re not brand new.</b> Pass the {current.title} skip test to jump ahead.
                  </p>
                  <Link className="ui-btn ui-btn--ghost" href={`/play/${current.id}/test`}>
                    Take the skip test
                  </Link>
                </div>
              )}
              <ol className="missions missions--worlds">
                {campaign.worlds.map((w) => {
                  const state = u.worlds[w.id];
                  const all = [...w.missions, ...(w.mastery ? [w.mastery] : [])];
                  const done = all.filter((m) => p.missions[m.id]).length;
                  const r = worldRepair(w, p);
                  const mentor = mentorFor(w.id);
                  const body = (
                    <>
                      <WorldThumb worldId={w.id} fixed={STORY_READY ? r.total : r.fixed} locked={state === "locked" || state === "coming-soon"} />
                      <span className="mission-node__text">
                        <span className="mission-node__num">World {w.num}{mentor ? ` · ${mentor.name}` : ""}</span>
                        <b>{w.title}</b>
                        <span>
                          {state === "coming-soon"
                            ? "Coming soon"
                            : state === "locked"
                              ? "Clear the world before to unlock"
                              : `${done} of ${all.length} missions${!STORY_READY && r.total ? ` · ${r.fixed === r.total ? "restored" : `${r.fixed} of ${r.total} fixed`}` : ""}`}
                        </span>
                      </span>
                      <span className="mission-node__go">{state === "complete" ? "✓" : state === "open" ? "Enter" : <img className="mission-node__lock" src="/art/flat/ui/lock.webp" alt="Locked" width={128} height={128} />}</span>
                    </>
                  );
                  const cls = `mission-node ${state === "complete" ? "is-done" : state === "open" ? "is-open" : "is-locked"}`;
                  return (
                    <li key={w.id}>
                      {state === "open" || state === "complete" ? (
                        <Link href={`/play/${w.id}`} className={cls}>
                          {body}
                        </Link>
                      ) : (
                        <div className={cls} aria-disabled>
                          {body}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>
            </section>
          </>
        );
      }}
    </PlayShell>
  );
}
