"use client";
// Plays any mission from content, then shows the rewards and the way on.
import { mentorFor } from "@/content/mentors";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import type { Mission } from "@/lib/lesson/types";
import type { Score } from "@/lib/lesson/engine";
import { effectiveRoast, type Award } from "@/lib/progression";
import { progression } from "@/lib/progressionStore";
import type { CampaignIndex } from "@/lib/campaign/types";
import { computeUnlocks, missionAfter } from "@/lib/campaign/unlocks";
import { play } from "@/lib/sound";
import { ArtSlot, Stars, Tape } from "@/components/ui";
import { PlayShell } from "./PlayShell";
import { MissionPlayer } from "./MissionPlayer";
import { MoodFace, PopIn } from "./Motion";
import { missionHref } from "./CampaignMap";
import { DoorScene } from "./DoorScene";
import { rivalFor } from "@/content/rivalFlirt";

type Done = { score: Score; award: Award };

export function MissionRoute({ campaign, mission }: { campaign: CampaignIndex; mission: Mission }) {
  const router = useRouter();
  const [done, setDone] = useState<Done | null>(null);
  const [run, setRun] = useState(0);
  const world = campaign.worlds.find((w) => w.id === mission.world)!;
  const onDone = useCallback(
    (score: Score) => {
      setDone({ score, award: progression.complete({ missionId: mission.id, stars: score.stars, conquered: score.conquered }) });
      play(mission.kind === "mastery" ? "levelup" : "clear");
    },
    [mission.id, mission.kind],
  );

  return (
    <PlayShell tone={done ? "twilight" : "day"}>
      {(p) => {
        const u = computeUnlocks(campaign, p);
        if (!done && u.missions[mission.id] === "locked") {
          return (
            <section className="results">
              <h1>{mission.title}</h1>
              <p className="results__score">This one is still locked. Clear the missions before it first.</p>
              <Link className="ui-btn ui-btn--mint ui-btn--big" href={`/play/${world.id}`}>
                Back to {world.title}
              </Link>
            </section>
          );
        }
        if (!done) {
          return <MissionPlayer key={run} mission={mission} mentor={mentorFor(world.id)} roast={effectiveRoast(p.profile)} onExit={() => router.push(`/play/${world.id}`)} onDone={onDone} />;
        }
        // The end of the game: the last world's mastery, passed for the first time → the secret door.
        const isFinal = mission.kind === "mastery" && campaign.worlds[campaign.worlds.length - 1]?.id === world.id;
        if (isFinal && u.worlds[world.id] === "complete" && !p.profile.secretTipAt) {
          return <DoorScene rival={rivalFor(p.profile.gender, p.profile.rival)} onDone={() => progression.setProfile({ secretTipAt: new Date().toISOString() })} />;
        }
        const next = missionAfter(campaign, mission.id);
        const nextOpen = next && u.missions[next.id] !== "locked";
        return (
          <section className="results">
            <Tape as="h2">{mission.kind === "mastery" ? "World mastered!" : "Mission cleared!"}</Tape>
            <div className="results__cast">
              <PopIn className="results__sollie">
                <ArtSlot id="sollie.levelup" alt="Sollie celebrating" />
              </PopIn>
              {mentorFor(world.id) && <MoodFace who={mentorFor(world.id)!} mood="proud" className="results__mentor" />}
            </div>
            <p className="territory__eyebrow">{mission.kind === "mastery" ? "Mastery challenge" : world.title}</p>
            <h1>{mission.title}</h1>
            <Stars n={done.score.stars} />
            <p className="results__score">
              {done.score.correct} of {done.score.total} right on the first try
            </p>
            <ul className="results__lines">
              {done.award.lines.map((l, i) => (
                <li key={l.label} style={{ animationDelay: `${0.5 + i * 0.12}s` }}>
                  <span>{l.label}</span>
                  <b>+{l.xp} XP</b>
                </li>
              ))}
            </ul>
            {done.award.fragment && (
              <div className="results__fragment">
                <ArtSlot id={world.art.fragment ?? "atlas.fragment"} className="results__fragment-art" decorative />
                <p>
                  <b>Atlas fragment found.</b> One more piece of The Lost Atlas.
                </p>
              </div>
            )}
            {mission.kind === "mastery" && u.worlds[world.id] === "complete" && (
              <p className="results__note">
                <b>{world.title} complete.</b> {next ? "The next world is open." : "That's the whole map so far."}
              </p>
            )}
            {!done.award.firstClear && <p className="results__note">Replays pay practice XP only. First-clear rewards are paid once.</p>}
            <div className="results__actions">
              {next && nextOpen && (
                <Link className="ui-btn ui-btn--mint ui-btn--big" href={missionHref(next.world, next.id)}>
                  Next: {next.title}
                </Link>
              )}
              <button
                type="button"
                className="ui-btn ui-btn--ghost ui-btn--big"
                onClick={() => {
                  setDone(null);
                  setRun((r) => r + 1);
                }}
              >
                Play again
              </button>
              <Link className="ui-btn ui-btn--ghost ui-btn--big" href={`/play/${world.id}`}>
                Back to {world.title}
              </Link>
            </div>
          </section>
        );
      }}
    </PlayShell>
  );
}
