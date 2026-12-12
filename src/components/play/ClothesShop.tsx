"use client";
// The island clothes shop (designer e2b6202): pick a slot, tap an item to try it on, buy it with $TOPIA,
// wear it. Shown in the Topia shop once OUTFITS_READY is on (content/outfits.ts). $TOPIA is game money only.
import { useState } from "react";
import Link from "next/link";
import { progression } from "@/lib/progressionStore";
import type { TopiaState } from "@/lib/topia";
import type { PlayerLook } from "@/content/playerLook";
import { SLOTS, itemsFor, outfitItem, outfitKey, ownsItem, putOn, takeOff, wearOf, type Slot } from "@/content/outfits";
import { PlayerFigure } from "@/components/PlayerFigure";
import { TactileButton } from "@/components/ui";

const OPTIONAL: Slot[] = ["swim", "dress", "top", "bottom"]; // shoes stay on; anything else can come off

export function ClothesShop({ look, topia }: { look: PlayerLook; topia: TopiaState }) {
  const items = itemsFor(look.base);
  const slots = SLOTS.filter((s) => items.some((i) => i.slot === s.id));
  const [slot, setSlot] = useState<Slot>(slots[0]?.id ?? "top");
  const [pick, setPick] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const wear = wearOf(look);
  const item = outfitItem(pick ?? undefined);
  const preview: PlayerLook = item ? { ...look, wear: putOn(wear, item) } : { ...look, wear };
  const own = item ? ownsItem(topia.owned, look.base, item.id) : false;
  const wearing = item ? wear[item.slot] === item.id : false;
  const setWear = (w: ReturnType<typeof wearOf>) => progression.setProfile({ look: { ...look, outfit: undefined, wear: w } });

  return (
    <div className="cshop">
      <div className="cshop__stage">
        <PlayerFigure look={preview} className="cshop__fig" />
        <div className="cshop__panel" aria-live="polite">
          {item ? (
            <>
              <b className="cshop__name">{item.name}</b>
              {note && <p className="shop__ok" role="status">{note}</p>}
              {wearing ? (
                OPTIONAL.includes(item.slot) ? (
                  <TactileButton tone="ghost" onClick={() => { setWear(takeOff(wear, item.slot)); setNote(null); }}>
                    Take off
                  </TactileButton>
                ) : (
                  <p className="cshop__hint">You&apos;re wearing it.</p>
                )
              ) : own ? (
                <TactileButton tone="mint" onClick={() => { setWear(putOn(wear, item)); setNote(null); }}>
                  Wear
                </TactileButton>
              ) : (
                <>
                  <TactileButton
                    tone="mint"
                    disabled={topia.balance < item.price}
                    aria-label={`Buy ${item.name} for ${item.price} $TOPIA`}
                    onClick={() => {
                      if (progression.buy(outfitKey(item.id), item.price)) {
                        setWear(putOn(wear, item));
                        setNote("Bought, and you're wearing it.");
                      }
                    }}
                  >
                    <span className="topia-coin" aria-hidden /> {item.price}
                  </TactileButton>
                  {topia.balance < item.price && <p className="cshop__hint">You need {item.price - topia.balance} more $TOPIA.</p>}
                </>
              )}
            </>
          ) : (
            <p className="cshop__hint">Tap anything to try it on. You only pay when you buy.</p>
          )}
        </div>
      </div>

      <div className="cshop__tabs" role="tablist" aria-label="Clothes">
        {slots.map((s) => (
          <button key={s.id} type="button" role="tab" aria-selected={slot === s.id} className={slot === s.id ? "is-on" : ""} onClick={() => { setSlot(s.id); setPick(null); setNote(null); }}>
            {s.label}
          </button>
        ))}
      </div>

      <ul className="cshop__grid" role="tabpanel">
        {items
          .filter((i) => i.slot === slot)
          .map((i) => {
            const mine = ownsItem(topia.owned, look.base, i.id);
            const on = wear[i.slot] === i.id;
            return (
              <li key={i.id}>
                <button type="button" className={`cshop__tile${pick === i.id ? " is-picked" : ""}${on ? " is-on" : ""}`} aria-pressed={pick === i.id} onClick={() => { setPick(i.id); setNote(null); }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={i.thumb} alt="" width={512} height={512} loading="lazy" />
                  <span className="cshop__label">{i.name.split(" · ")[1] ?? i.name}</span>
                  <span className="cshop__price">{on ? "Wearing" : mine ? "Owned" : <><span className="topia-coin" aria-hidden /> {i.price}</>}</span>
                </button>
              </li>
            );
          })}
      </ul>
      <p className="shop__note">
        Change outfits any time in <Link href="/play/cast">your look</Link>.
      </p>
    </div>
  );
}
