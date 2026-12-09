"use client";
// A world's skip test: its mastery challenge with no retries. 80% right on the
// first try plus the real-data step passes the world; a fail costs nothing and
// can be retaken tomorrow.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import type { Mission } from "@/lib/lesson/types";
import type { Score } from "@/lib/lesson/engine";
import type { CampaignIndex } from "@/lib/campaign/types";
import { computeUnlocks } from "@/lib/campaign/unlocks";
import { canTakePlacement, effectiveRoast, PLACEMENT_PASS, type Award } from "@/lib/progression";
import { localDay, progression } from "@/lib/progressionStore";
import { ArtSlot, TactileButton } from "@/components/ui";
import { PlayShell } from "./PlayShell";
import { MissionPlayer } from "./MissionPlayer";

type Result = { score: Score; passed: boolean; award: Award | null };

export function PlacementRoute({ campaign, worldId, mastery }: { campaign: CampaignIndex; worldId: string; mastery: Mission }) {
  const router = useRouter();
  const w = campaign.worlds.find((x) => x.id === worldId)!;
  const [playing, setPlaying] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const onDone = useCallback(
    (score: Score) => {
      const r = progression.placement(worldId, mastery.id, { correct: score.correct, total: score.total, conquered: score.conquered, stars: score.stars });
      setResult({ score, passed: r.passed, award: r.award });
    },
    [worldId, mastery.id],
  );
  const pct = Math.round(PLACEMENT_PASS * 100);
  const nextWorld = campaign.worlds.slice(w.num).find((x) => x.status === "live");

  return (
    <PlayShell tone={playing && !result ? "day" : "twilight"}>
      {(p) => {
        if (result) {
          return (
            <section className="results">
              <ArtSlot id={result.passed ? "sollie.levelup" : "sollie.hint"} className="results__sollie" decorative />
              <h1>{result.passed ? `You skipped ${w.title}` : "Not this time"}</h1>
              <p className="results__score">
                {result.score.correct} of {result.score.total} right first time{result.score.conquered ? "" : ", real-data step missed"}.
              </p>
              <p className="results__note">
                {result.passed
                  ? `${w.title} counts as complete${result.award ? ` (+${result.award.xp} XP)` : ""}. Its missions stay open if you want them later.`
                  : `You need ${pct}% and the real-data step. Nothing is lost: keep learning from where you are and try the test again tomorrow.`}
              </p>
              {result.passed && nextWorld ? (
                <Link className="ui-btn ui-btn--mint ui-btn--big" href={`/play/${nextWorld.id}`}>
                  On to {nextWorld.title}
                </Link>
              ) : (
                <Link className="ui-btn ui-btn--mint ui-btn--big" href={`/play/${w.id}`}>
                  Back to {w.title}
                </Link>
              )}
            </section>
          );
        }
        const u = computeUnlocks(campaign, p);
        const state = u.worlds[w.id];
        const blocked =
          state === "complete" ? `${w.title} is already complete.` : state !== "open" ? `Reach ${w.title} first: worlds are skipped in order.` : !canTakePlacement(p, w.id, localDay()) ? "You took this test today. Try again tomorrow." : null;
        if (blocked) {
          return (
            <section className="results">
              <h1>Skip test: {w.title}</h1>
              <p className="results__score">{blocked}</p>
              <Link className="ui-btn ui-btn--mint ui-btn--big" href={`/play/${w.id}`}>
                Back to {w.title}
              </Link>
            </section>
          );
        }
        if (playing) {
          return <MissionPlayer mission={mastery} roast={effectiveRoast(p.profile)} retry={false} exitLabel="Leave the test" onExit={() => router.push(`/play/${w.id}`)} onDone={onDone} />;
        }
        return (
          <section className="results placement">
            <ArtSlot id="sollie.idle" className="results__sollie" decorative />
            <p className="territory__eyebrow">Skip test</p>
            <h1>Already know {w.title}?</h1>
            <ul className="rival__facts">
              <li>The questions come from this world&apos;s mastery challenge, including one on real market data.</li>
              <li>Get {pct}% right on the first try and the real-data step to skip the whole world.</li>
              <li>No second tries inside the test. If you don&apos;t pass, nothing is lost; you can retake it tomorrow.</li>
            </ul>
            <TactileButton big onClick={() => setPlaying(true)}>
              Start the test
            </TactileButton>
            <Link className="linkish" href={`/play/${w.id}`}>
              No thanks, I&apos;ll learn it
            </Link>
          </section>
        );
      }}
    </PlayShell>
  );
}
