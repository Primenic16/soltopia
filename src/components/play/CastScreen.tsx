"use client";
// Meet the cast (owner, 2026-12-11: "I also want to see the characters... ship the characters").
// You (with the character creator), the guides, the six mentors, the two rivals and the islanders.
import type { CampaignIndex } from "@/lib/campaign/types";
import { progression } from "@/lib/progressionStore";
import { MENTORS } from "@/content/mentors";
import { ARNOLD } from "@/content/arnold";
import { ISLANDERS, islanderArt } from "@/content/cast";
import { DEFAULT_LOOK, HAIR_COLORS, PLAYER_OPTIONS, SKIN_TONES, swatch, type PlayerBase, type PlayerLook } from "@/content/playerLook";
import { ArtSlot } from "@/components/ui";
import { PlayerFigure } from "@/components/PlayerFigure";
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
    <PlayShell tone="twilight" tab="sollie">
      {(p) => {
        const base: PlayerBase = p.profile.look?.base ?? (p.profile.gender === "male" ? "male" : "female");
        const look: PlayerLook = p.profile.look?.base === base ? p.profile.look : DEFAULT_LOOK[base];
        const set = (l: Partial<PlayerLook>) => progression.setProfile({ look: { ...look, ...l } });
        const opts = PLAYER_OPTIONS[base];
        return (
          <>
            <Hud p={p} campaign={campaign} />
            <div className="cast">
              <p className="territory__eyebrow">Soltopia</p>
              <h1 className="territory__title">Meet the cast</h1>

              <section className="cast__you" aria-labelledby="you-h">
                <PlayerFigure look={look} className="cast__you-fig" />
                <div className="cast__you-pick">
                  <h2 id="you-h">You{p.profile.name ? `, ${p.profile.name}` : ""}</h2>
                  <p className="cast__hint">Make your look. Sollie will recognise you.</p>
                  <div className="cast__seg" role="radiogroup" aria-label="Body">
                    {(["female", "male"] as const).map((b) => (
                      <button key={b} type="button" role="radio" aria-checked={base === b} className={base === b ? "is-on" : ""} onClick={() => progression.setProfile({ look: DEFAULT_LOOK[b] })}>
                        {b === "female" ? "Female" : "Male"}
                      </button>
                    ))}
                  </div>
                  <p className="cast__label">Build</p>
                  <div className="cast__chips">
                    {opts.builds.map((o) => (
                      <button key={o.id} type="button" aria-pressed={look.build === o.id} className={look.build === o.id ? "is-on" : ""} onClick={() => set({ build: o.id })}>
                        {o.label}
                      </button>
                    ))}
                  </div>
                  <p className="cast__label">Skin tone <span>{swatch(SKIN_TONES, look.skin).label}</span></p>
                  <div className="cast__swatches" role="radiogroup" aria-label="Skin tone">
                    {SKIN_TONES.map((s) => (
                      <button key={s.id} type="button" role="radio" aria-checked={swatch(SKIN_TONES, look.skin).id === s.id} aria-label={s.label} title={s.label} style={{ background: s.show }} onClick={() => set({ skin: s.id })} />
                    ))}
                  </div>
                  <p className="cast__label">Hair</p>
                  <div className="cast__chips">
                    {opts.hair.map((o) => (
                      <button key={o.id} type="button" aria-pressed={look.hair === o.id} className={look.hair === o.id ? "is-on" : ""} onClick={() => set({ hair: o.id })}>
                        {o.label}
                      </button>
                    ))}
                  </div>
                  <p className="cast__label">Hair colour <span>{swatch(HAIR_COLORS, look.hairColor).label}</span></p>
                  <div className="cast__swatches" role="radiogroup" aria-label="Hair colour">
                    {HAIR_COLORS.map((s) => (
                      <button key={s.id} type="button" role="radio" aria-checked={swatch(HAIR_COLORS, look.hairColor).id === s.id} aria-label={s.label} title={s.label} style={{ background: s.show }} onClick={() => set({ hairColor: s.id })} />
                    ))}
                  </div>
                  <p className="cast__soon">Clothes and eye styles are being drawn. They&apos;ll appear here, and in the shop.</p>
                </div>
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
                <Person flip art="flat.nathalie.full" name="Nathalie" about="Daily Rival. Same questions as you, every day." tag="Rival" />
                <Person flip="never" art="flat.dario.full" name="Dario" about="Daily Rival. He thinks he reads charts better than you." tag="Rival" />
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
