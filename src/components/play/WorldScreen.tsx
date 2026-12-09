"use client";
// One world's mission path: any number of story missions, then the mastery challenge.
import Link from "next/link";
import type { CampaignIndex, MissionSummary } from "@/lib/campaign/types";
import { computeUnlocks, type MissionLock } from "@/lib/campaign/unlocks";
import { canTakePlacement } from "@/lib/progression";
import { localDay } from "@/lib/progressionStore";
import { ArtSlot, Stars } from "@/components/ui";
import { Hud, PlayShell } from "./PlayShell";
import { missionHref } from "./CampaignMap";
import { MentorSays } from "./MissionPlayer";
import { mentorFor } from "@/content/mentors";

export function WorldScreen({ campaign, worldId }: { campaign: CampaignIndex; worldId: string }) {
  const w = campaign.worlds.find((x) => x.id === worldId)!;
  return (
    <PlayShell tone="twilight" tab="adventure">
      {(p) => {
        const u = computeUnlocks(campaign, p);
        if (u.worlds[w.id] !== "open" && u.worlds[w.id] !== "complete") {
          return (
            <>
              <Hud p={p} campaign={campaign} back={{ href: "/play", label: "Map" }} />
              <section className="territory">
                <h1 className="territory__title">{w.title}</h1>
                <p className="territory__blurb">{w.status === "planned" ? "This world is coming soon." : "Clear the world before this one to unlock it."}</p>
              </section>
            </>
          );
        }
        const node = (m: MissionSummary, lock: MissionLock) => {
          const rec = p.missions[m.id];
          const body = (
            <>
              <ArtSlot id={m.kind === "mastery" ? `${w.id}.mastery.node` : `${w.id}.node.${m.num}`} className="mission-node__art" decorative />
              <span className="mission-node__text">
                <span className="mission-node__num">{m.kind === "mastery" ? "Mastery challenge" : `Mission ${m.num}`}</span>
                <b>{m.title}</b>
                <span>{lock === "locked" ? (m.kind === "mastery" ? "Clear every mission in this world to unlock" : "Clear the mission before to unlock") : m.goal}</span>
              </span>
              {rec ? <Stars n={rec.stars} /> : lock === "open" ? <span className="mission-node__go">Start</span> : <span aria-label="Locked">🔒</span>}
            </>
          );
          const cls = `mission-node ${m.kind === "mastery" ? "mission-node--mastery" : ""} ${lock === "done" ? "is-done" : lock === "open" ? "is-open" : "is-locked"}`;
          return (
            <li key={m.id}>
              {lock === "locked" ? (
                <div className={cls} aria-disabled>
                  {body}
                </div>
              ) : (
                <Link href={missionHref(w.id, m.id)} className={cls}>
                  {body}
                </Link>
              )}
            </li>
          );
        };
        return (
          <>
            <Hud p={p} campaign={campaign} back={{ href: "/play", label: "Map" }} />
            <section className="territory">
              <p className="territory__eyebrow">World {w.num}</p>
              <h1 className="territory__title">{w.title}</h1>
              <p className="territory__blurb">{w.blurb}</p>
              {mentorFor(w.id) && <MentorSays mentor={mentorFor(w.id)!} line={mentorFor(w.id)!.lines.world} />}
              {w.art.diorama && <ArtSlot id={w.art.diorama} className="territory__diorama" />}
              {u.worlds[w.id] === "open" && w.mastery && (
                <div className="skip">
                  {canTakePlacement(p, w.id, localDay()) ? (
                    <>
                      <p>
                        <b>Already know this?</b> Pass the skip test to jump to the next world.
                      </p>
                      <Link className="ui-btn ui-btn--ghost" href={`/play/${w.id}/test`}>
                        Take the skip test
                      </Link>
                    </>
                  ) : (
                    <p>You took the skip test today. You can try again tomorrow.</p>
                  )}
                </div>
              )}
              {p.placement[w.id]?.passed && <p className="skip skip--done">You skipped this world with the skip test. Its missions are open any time.</p>}
              <ol className="missions">
                {w.missions.map((m) => node(m, u.missions[m.id]))}
                {w.mastery && node(w.mastery, u.missions[w.mastery.id])}
              </ol>
            </section>
          </>
        );
      }}
    </PlayShell>
  );
}
