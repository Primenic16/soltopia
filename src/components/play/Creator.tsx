"use client";
// The character creator: body, build, skin tone, hairstyle, hair colour and outfit, with a live preview.
// Controlled (look + onChange) so onboarding can hold the look until the player finishes,
// while Me and Meet the cast save every change straight away.
import type { ProgressionState } from "@/lib/progression";
import Link from "next/link";
import { OUTFITS_READY, SLOTS, itemsFor, ownsItem, putOn, takeOff, wearOf, type Wear } from "@/content/outfits";
import { CLOTHES, clothesKey, DEFAULT_LOOK, HAIR_COLORS, PLAYER_OPTIONS, SKIN_TONES, swatch, type PlayerBase, type PlayerLook } from "@/content/playerLook";
import { PlayerFigure } from "@/components/PlayerFigure";

/** The saved look, or the default for the player's gender. */
export function currentLook(p: ProgressionState): PlayerLook {
  const base: PlayerBase = p.profile.look?.base ?? (p.profile.gender === "male" ? "male" : "female");
  return p.profile.look?.base === base ? p.profile.look : DEFAULT_LOOK[base];
}

export function Creator({ look, onChange, title, hint = "Make your look. Sollie will recognise you.", soon = true, owned }: { look: PlayerLook; onChange: (l: PlayerLook) => void; title?: string; hint?: string; soon?: boolean; /** Owned store items; without it (onboarding) the outfit picker is hidden. */ owned?: string[] }) {
  const set = (l: Partial<PlayerLook>) => onChange({ ...look, ...l });
  const opts = PLAYER_OPTIONS[look.base];
  return (
    <>
      <PlayerFigure look={look} className="cast__you-fig" />
      <div className="cast__you-pick">
        {title && <h2 id="you-h">{title}</h2>}
        {hint && <p className="cast__hint">{hint}</p>}
        <div className="cast__seg" role="radiogroup" aria-label="Body">
          {(["female", "male"] as const).map((b) => (
            <button key={b} type="button" role="radio" aria-checked={look.base === b} className={look.base === b ? "is-on" : ""} onClick={() => onChange({ ...DEFAULT_LOOK[b], skin: look.skin, hairColor: look.hairColor, outfit: look.outfit })}>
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
        {owned && OUTFITS_READY && <WearPicker look={look} owned={owned} onChange={(wear) => onChange({ ...look, outfit: undefined, wear })} />}
        {owned && !OUTFITS_READY && (
          <>
            <p className="cast__label">Outfit</p>
            <div className="cast__chips">
              <button type="button" aria-pressed={!look.outfit} className={!look.outfit ? "is-on" : ""} onClick={() => set({ outfit: undefined })}>
                Tee and shorts
              </button>
              {CLOTHES.map((c) =>
                owned.includes(clothesKey(c.id)) ? (
                  <button key={c.id} type="button" aria-pressed={look.outfit === c.id} className={look.outfit === c.id ? "is-on" : ""} onClick={() => set({ outfit: c.id })}>
                    {c.label}
                  </button>
                ) : (
                  <Link key={c.id} href="/play/shop#clothes" className="cast__chip-buy">
                    {c.label} · {c.price} $TOPIA
                  </Link>
                ),
              )}
            </div>
          </>
        )}
        {soon && !OUTFITS_READY && <p className="cast__soon">More clothes are being drawn. They&apos;ll appear here, and in the shop.</p>}
      </div>
    </>
  );
}

/** Clothes shop on: one row per slot with the clothes you own (the starter outfit is free). */
function WearPicker({ look, owned, onChange }: { look: PlayerLook; owned: string[]; onChange: (w: Wear) => void }) {
  const wear = wearOf(look);
  return (
    <>
      {SLOTS.map((s) => {
        const mine = itemsFor(look.base).filter((i) => i.slot === s.id && ownsItem(owned, look.base, i.id));
        if (!mine.length) return null;
        return (
          <div key={s.id}>
            <p className="cast__label">{s.label}</p>
            <div className="cast__chips">
              {s.id !== "shoes" && (
                <button type="button" aria-pressed={!wear[s.id]} className={!wear[s.id] ? "is-on" : ""} onClick={() => onChange(takeOff(wear, s.id))}>
                  None
                </button>
              )}
              {mine.map((i) => (
                <button key={i.id} type="button" aria-pressed={wear[s.id] === i.id} className={wear[s.id] === i.id ? "is-on" : ""} onClick={() => onChange(putOn(wear, i))}>
                  {i.name.split(" · ")[1] ? `${i.name.split(" · ")[0]}, ${i.name.split(" · ")[1].toLowerCase()}` : i.name}
                </button>
              ))}
            </div>
          </div>
        );
      })}
      <Link href="/play/shop#clothes" className="cast__chip-buy">
        More clothes in the shop
      </Link>
    </>
  );
}
