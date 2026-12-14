"use client";
// One world's mission path: any number of story missions, then the mastery challenge.
import { lookOf } from "@/content/playerLook";
import Link from "next/link";
import type { CampaignIndex } from "@/lib/campaign/types";
import { computeUnlocks } from "@/lib/campaign/unlocks";
import { canTakePlacement } from "@/lib/progression";
import { localDay } from "@/lib/progressionStore";
import { ArtSlot } from "@/components/ui";
import { Hud, PlayShell } from "./PlayShell";
import { MissionPath } from "./MissionPath";
import { MentorSays } from "./MissionPlayer";
import { mentorFor } from "@/content/mentors";
import { PLAYER_IN_SCENES, STAGES } from "@/content/stages";
import { asset } from "@/content/assets";
import { WorldStage, fixedSpots } from "./WorldStage";
import { WORLD_FIXES } from "@/content/worldFixes";
import { Icon, NextArrow } from "@/components/ui/kit";
import { STORY_READY } from "@/lib/arena";
import { readTopia } from "@/lib/topia";
import { MentorHome } from "./RugMountain";
import { MENTOR_STORY } from "@/content/story";
import { villainOfWorld } from "@/content/villains";
import { villainsBeaten } from "@/lib/arena";

/** Has this world's villain been caught? Then the mentor's story moves on (content/story.ts). */
const caughtHere = (topia: unknown, world: string) => {
  const v = villainOfWorld(world);
  return !!v && villainsBeaten(readTopia(topia)).includes(v.id);
};

export function WorldScreen({ campaign, worldId }: { campaign: CampaignIndex; worldId: string }) {
  const w = campaign.worlds.find((x) => x.id === worldId)!;
  const stage = STAGES[w.id];
  const sceneFile = stage ? (WORLD_FIXES[w.id]?.restored ?? asset(stage.scene).file) : undefined;
  return (
    <PlayShell tone="twilight" tab="adventure" worldId={w.id}>
      {/* Phone: the world's stage, then the path below. Desktop: the stage stays pinned on the
          left and the path scrolls on the right (docs/STYLE_BIBLE.md, section 4). */}
      {(p) => {
        const u = computeUnlocks(campaign, p);
        if (u.worlds[w.id] !== "open" && u.worlds[w.id] !== "complete") {
          return (
            <>
              <Hud p={p} campaign={campaign} back={{ href: "/play/map", label: "Map" }} />
              <section className="territory">
                <h1 className="territory__title">{w.title}</h1>
                <p className="territory__blurb">{w.status === "planned" ? "This world is coming soon." : "Clear the world before this one to unlock it."}</p>
              </section>
            </>
          );
        }
        return (
          <>
            <Hud p={p} campaign={campaign} back={{ href: "/play/map", label: "Map" }} />
            <section className={stage && sceneFile ? "territory territory--world" : "territory"}>
              <div className="territory__side">
              {STAGES[w.id] && mentorFor(w.id) && asset(STAGES[w.id].scene).file ? (
                <>
                  <WorldStage
                    stage={STAGES[w.id]}
                    mentor={mentorFor(w.id)!}
                    eyebrow={`World ${w.num}`}
                    title={w.title}
                    worldId={w.id}
                    look={PLAYER_IN_SCENES ? lookOf(p.profile) : undefined}
                    // Once this world's villain is caught, the mentor is grateful and drops a clue (content/story.ts).
                    talk={caughtHere(p.topia, w.id) ? MENTOR_STORY[w.id]?.talkAfter : undefined}
                    // The story (docs/STORY.md): worlds are whole; only the mentor's home is wrecked (card below).
                    fixed={STORY_READY ? (WORLD_FIXES[w.id]?.spots.length ?? 0) : fixedSpots(w.id, w.missions.filter((m) => p.missions[m.id]).length, w.missions.length, !!(w.mastery && p.missions[w.mastery.id]))}
                  />
                  <p className="territory__blurb">{w.blurb}</p>
                  {STORY_READY && <MentorHome world={w.id} topia={readTopia(p.topia)} fixes={WORLD_FIXES[w.id]} />}
                </>
              ) : (
                <>
                  <p className="territory__eyebrow">World {w.num}</p>
                  <h1 className="territory__title">{w.title}</h1>
                  <p className="territory__blurb">{w.blurb}</p>
                  {mentorFor(w.id) && <MentorSays mentor={mentorFor(w.id)!} line={(caughtHere(p.topia, w.id) && MENTOR_STORY[w.id]?.after) || mentorFor(w.id)!.lines.world} />}
                  {w.art.diorama && <ArtSlot id={w.art.diorama} className="territory__diorama" />}
                </>
              )}
              {u.worlds[w.id] === "open" && w.mastery && (
                <div className="skip">
                  <span className="skip__badge" aria-hidden>
                    {Icon.target}
                  </span>
                  {canTakePlacement(p, w.id, localDay()) ? (
                    <>
                      <p>
                        <b>Already know this?</b> Pass the skip test to jump to the next world.
                      </p>
                      <Link className="ui-btn ui-btn--ghost" href={`/play/${w.id}/test`}>
                        Take the skip test
                        <NextArrow />
                      </Link>
                    </>
                  ) : (
                    <p>You took the skip test today. You can try again tomorrow.</p>
                  )}
                </div>
              )}
              {p.placement[w.id]?.passed && <p className="skip skip--done">You skipped this world with the skip test. Its missions are open any time.</p>}
              </div>
              <div className="territory__path">
              <MissionPath worldId={w.id} worldNum={w.num} stops={w.mastery ? [...w.missions, w.mastery] : w.missions} locks={u.missions} p={p} mentor={mentorFor(w.id)} />
              <Link className="cast-link toc-link" href={`/play/learn#${w.id}`}>Every lesson in this world →</Link>
              </div>
            </section>
          </>
        );
      }}
    </PlayShell>
  );
}
