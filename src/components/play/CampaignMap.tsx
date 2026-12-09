"use client";
// The campaign map: every world in campaign.json, in order. Placeholder layout
// (a list) until the approved island-map art and UI design land.
import Link from "next/link";
import type { CampaignIndex } from "@/lib/campaign/types";
import { computeUnlocks } from "@/lib/campaign/unlocks";
import { canTakePlacement } from "@/lib/progression";
import { localDay } from "@/lib/progressionStore";
import { ArtSlot } from "@/components/ui";
import { Hud, PlayShell } from "./PlayShell";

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
              <p className="territory__eyebrow">{campaign.title}</p>
              <h1 className="territory__title">{Object.keys(p.missions).length ? (p.profile.name ? `Welcome back, ${p.profile.name}` : "Welcome back") : p.profile.name ? `Welcome, ${p.profile.name}` : "The island"}</h1>
              <ArtSlot id="island.map" className="territory__diorama" />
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
                  const body = (
                    <>
                      <ArtSlot id={w.art.diorama ?? `world.${w.num}.icon`} className="mission-node__art" decorative />
                      <span className="mission-node__text">
                        <span className="mission-node__num">World {w.num}</span>
                        <b>{w.title}</b>
                        <span>
                          {state === "coming-soon" ? "Coming soon" : state === "locked" ? "Clear the world before to unlock" : `${done} of ${all.length} cleared`}
                        </span>
                      </span>
                      <span className="mission-node__go">{state === "complete" ? "✓" : state === "open" ? "Enter" : "🔒"}</span>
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
