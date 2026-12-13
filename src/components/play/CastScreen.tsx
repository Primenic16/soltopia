"use client";
// Meet the cast (owner, 2026-12-11: "I also want to see the characters... ship the characters").
// You (with the character creator), the guides, the six mentors, the two rivals and the islanders.
import type { CampaignIndex } from "@/lib/campaign/types";
import { progression } from "@/lib/progressionStore";
import { MENTORS } from "@/content/mentors";
import { ARNOLD } from "@/content/arnold";
import { ISLANDERS, islanderArt } from "@/content/cast";
import { ArtSlot } from "@/components/ui";
import { readTopia } from "@/lib/topia";
import { Creator, currentLook } from "./Creator";
import { CAST_READY } from "@/content/players";
import { CharacterPicker, milestoneFacts } from "./CharacterPicker";
import { Hud, PlayShell } from "./PlayShell";

/** Mirror every second card so the cast doesn't all face one way (owner, 2026-12-11).
 *  "never" for art that can't be mirrored (Arnold's rising chart, Dario's watch on his left wrist). */
function Person({ art, name, about, tag, flip }: { art: string; name: string; about: string; tag?: string; flip?: boolean | "never" }) {
  return (
    <li className={`cast__card${flip === true ? " is-flipped" : ""}${flip === "never" ? " no-flip" : ""}`}>
      <div className="cast__pic">
        <ArtSlot id={art} decorative />
      </div>
      {tag && <span className="cast__tag">{tag}</span>}
      <h3>{name}</h3>
      <p>{about}</p>
    </li>
  );
}

export function CastScreen({ campaign }: { campaign: CampaignIndex }) {
  const worldName = Object.fromEntries(campaign.worlds.map((w) => [w.id, `World ${w.num} · ${w.title}`]));
  return (
    <PlayShell tone="twilight" tab="me">
      {(p) => {
        const look = currentLook(p);
        return (
          <>
            <Hud p={p} campaign={campaign} />
            <div className="cast">
              <p className="territory__eyebrow">Soltopia</p>
              <h1 className="territory__title">Meet the cast</h1>

              <section className="cast__you" aria-labelledby="you-h">
                {CAST_READY ? (
                  <CharacterPicker look={look} owned={readTopia(p.topia).owned} balance={readTopia(p.topia).balance} facts={milestoneFacts(campaign, p)} onChange={(l) => progression.setProfile({ look: l })} title={`You${p.profile.name ? `, ${p.profile.name}` : ""}`} />
                ) : (
                  <Creator look={look} owned={readTopia(p.topia).owned} onChange={(l) => progression.setProfile({ look: l })} title={`You${p.profile.name ? `, ${p.profile.name}` : ""}`} />
                )}
              </section>

              <h2 className="cast__h">Your guides</h2>
              <ul className="cast__grid">
                <Person art="sollie.idle" name="Sollie" about="The dodo who teaches crypto. Dodos can't fly, so he climbs." tag="Guide" />
                <Person flip="never" art={ARNOLD.art} name={ARNOLD.name} about="The gecko who reads real market data with you. Never guesses a number." tag="Market data" />
              </ul>

              <h2 className="cast__h">The mentors</h2>
              <ul className="cast__grid">
                {Object.entries(MENTORS).map(([world, m]) => (
                  <Person key={world} art={m.art} name={m.name} about={m.role.split(",")[0]} tag={worldName[world] ?? undefined} />
                ))}
              </ul>

              <h2 className="cast__h">Your rivals</h2>
              <ul className="cast__grid">
                <Person flip art="flat.nathalie.full" name="Nathalie" about="Washed ashore like you, and wants the credit for catching the raiders. Who's the better raider-hunter today?" tag="Rival" />
                <Person flip="never" art="flat.dario.full" name="Dario" about="Washed ashore like you, and wants the credit for catching the raiders. He thinks he reads charts better than you." tag="Rival" />
              </ul>

              <h2 className="cast__h">Islanders</h2>
              <ul className="cast__grid">
                {ISLANDERS.map((i) => (
                  <Person key={i.id} art={islanderArt(i.id)} name={i.name} about={i.about} tag="Islander" />
                ))}
              </ul>
            </div>
          </>
        );
      }}
    </PlayShell>
  );
}
