"use client";
// Plays any mission from content, then shows the rewards and the way on.
import { TopiaLine } from "./TopiaLine";
import { CoinGeckoSponsor } from "./CoinGecko";
import { sollieScale } from "@/content/scale";
import type { CSSProperties } from "react";
import { missionCode } from "@/lib/campaign/code";
import { mentorFor } from "@/content/mentors";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import type { Mission } from "@/lib/lesson/types";
import type { Score } from "@/lib/lesson/engine";
import { effectiveRoast, liveStreak, type Award } from "@/lib/progression";
import { localDay } from "@/lib/progressionStore";
import { progression } from "@/lib/progressionStore";
import type { CampaignIndex } from "@/lib/campaign/types";
import { computeUnlocks, missionAfter } from "@/lib/campaign/unlocks";
import { play } from "@/lib/sound";
import { ArtSlot, Stars, Tape } from "@/components/ui";
import { PlayShell } from "./PlayShell";
import { MissionPlayer } from "./MissionPlayer";
import { MoodFace, PopIn } from "./Motion";
import { Highlight, Icon, NextArrow, StatTile } from "@/components/ui/kit";
import { missionHref } from "./CampaignMap";
import { DoorScene } from "./DoorScene";
import { rivalFor } from "@/content/rivalFlirt";
import { ACHIEVEMENTS } from "@/content/achievements";
import { isEarned } from "@/lib/achievements";
import { ShareOnX } from "./ShareOnX";
import { celebrate } from "./MomentCard";
import { ARENA_MENTORS, ARENA_READY } from "@/lib/arena";
import { readTopia } from "@/lib/topia";

type Done = { score: Score; award: Award };

export function MissionRoute({ campaign, mission }: { campaign: CampaignIndex; mission: Mission }) {
  const router = useRouter();
  const [done, setDone] = useState<Done | null>(null);
  const [run, setRun] = useState(0);
  const world = campaign.worlds.find((w) => w.id === mission.world)!;
  const onDone = useCallback(
    (score: Score) => {
      const before = progression.get();
      setDone({ score, award: progression.complete({ missionId: mission.id, world: mission.world, stars: score.stars, conquered: score.conquered, mastery: mission.kind === "mastery", correct: score.correct, total: score.total }) });
      play(mission.kind === "mastery" ? "levelup" : "clear");
      celebrate(before, campaign);
    },
    [mission.id, mission.kind, mission.world, campaign],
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
        // A mentor fight this lesson just opened (owner 2026-12-13): the next world's mentor when this lesson cleared
        // the world, or this world's mentor after your first mission here. Only while that mentor is unbeaten.
        const owned = readTopia(p.topia).owned;
        const nextWorld = campaign.worlds[campaign.worlds.findIndex((w) => w.id === world.id) + 1];
        const firstHere = done.award.firstClear && world.missions.filter((m) => p.missions[m.id]).length === 1;
        const fightWorld = mission.kind === "mastery" && u.worlds[world.id] === "complete" && nextWorld && u.worlds[nextWorld.id] === "open" ? nextWorld.id : firstHere ? world.id : null;
        const fightMentor = ARENA_READY && fightWorld ? ARENA_MENTORS.find((m) => m.world === fightWorld && !owned.includes(m.gear.id)) : undefined;
        return (
          <section className="results results--cleared" data-world={world.id}>
            <div className="results__stage">
              <Tape as="h2">
                {mission.kind === "mastery" ? (
                  <>
                    World <Highlight>mastered!</Highlight>
                  </>
                ) : (
                  <>
                    Mission <Highlight>cleared!</Highlight>
                  </>
                )}
              </Tape>
              <div className="results__cast" style={{ "--sollie-k": sollieScale("proud") } as CSSProperties}>
                <PopIn className="results__sollie">
                  <ArtSlot id="sollie.levelup" alt="Sollie celebrating" />
                </PopIn>
                {mentorFor(world.id) && <MoodFace who={mentorFor(world.id)!} mood="proud" className={`results__mentor${mentorFor(world.id)!.facesRight?.includes("proud") ? " is-flipped" : ""}`} />}
              </div>
            </div>
            <p className="territory__eyebrow">{missionCode(world.num, [...world.missions, world.mastery].find((x) => x?.id === mission.id) ?? { num: 0, kind: mission.kind })} · {mission.kind === "mastery" ? "CoinGecko Challenge" : world.title}</p>
            <h1>{mission.title}</h1>
            <div className="results__stats">
              <StatTile icon={Icon.crown} tone="sun" label="Stars" value={<Stars n={done.score.stars} />} sub={`${done.score.correct} of ${done.score.total} first try`} />
              <StatTile icon={Icon.bolt} tone="lilac" label="XP earned" value={`+${done.award.xp}`} unit="XP" sub={`${p.xp} total`} />
              <StatTile icon={Icon.flame} tone="mint" label="Streak" value={liveStreak(p, localDay())} unit={liveStreak(p, localDay()) === 1 ? "day" : "days"} sub="in a row" />
            </div>
            <ul className="results__lines">
              {done.award.lines.map((l, i) => (
                <li key={l.label} style={{ animationDelay: `${0.5 + i * 0.12}s` }}>
                  <span>{l.label}</span>
                  <b>+{l.xp} XP</b>
                </li>
              ))}
            </ul>
            <TopiaLine gain={done.award.topia} />
            <CoinGeckoSponsor what={mission.kind === "mastery" ? "CoinGecko Challenge · live market data by" : "Live market data by"} />
            {/* The Solana devnet achievement, right where it's earned (critique 2026-12-12, #2). */}
            {ACHIEVEMENTS.filter((a) => a.onchain && !p.proofs[a.id] && isEarned(a, p, Object.fromEntries(campaign.worlds.map((w) => [w.id, w.mastery?.id ?? null])))).map((a) => (
              <div key={a.id} className="results__chain">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="results__chain-badge" src="/art/flat/ui/devnet_badge.webp" alt="" aria-hidden width={256} height={256} />
                <p>
                  <b>Achievement: {a.title}.</b> You can record it on Solana devnet, a free test network. No real money, and the game never sees your keys.
                </p>
                <Link className="ui-btn ui-btn--mint" href="/play/sollie#devnet">
                  Record on Solana devnet
                  <NextArrow />
                </Link>
              </div>
            ))}
            {mission.kind === "mastery" && u.worlds[world.id] === "complete" && (
              <p className="results__note">
                <b>{world.title} complete.</b> {next ? "The next world is open." : "That's the whole map so far."}
              </p>
            )}
            {!done.award.firstClear && <p className="results__note">Replays pay practice XP only. First-clear rewards are paid once.</p>}
            <ShareOnX className="results__share" />
            <div className="results__actions">
              {fightMentor && (
                <Link className="ui-btn ui-btn--sun ui-btn--big results__arena" href="/play/arena?mode=mentors">
                  Fight {mentorFor(fightMentor.world)?.name ?? "the mentor"} in the Arena
                  <NextArrow />
                </Link>
              )}
              {next && nextOpen && (
                <Link className="ui-btn ui-btn--mint ui-btn--big" href={missionHref(next.world, next.id)}>
                  Next: {next.title}
                  <NextArrow />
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
