"use client";
// Your characters, as a collection screen (owner 2026-12-14: "like a mobile-game collection screen"; layout pattern
// only, our own islanders, art and palette). Top: the picked character on a spotlight with an info bubble.
// Then "Owned n/N" with sort chips, then the grid; characters you don't own are purple silhouettes with a padlock
// and their $TOPIA price, and tapping one opens the unlock sheet. Every number is real: tier, coin, coin strength,
// Arena HP, power and price come from content/players, charCoins and powers. There is no "level" in the game, so
// none is shown. Onboarding reuses the same grid with only the two free starters. $TOPIA is game money only.
// The previous picker is archived in archive/picker_2026-12-14/.
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { holdShopMusic } from "@/lib/music";
import { boosted, strengthOf } from "@/content/charCoins";
import { CoinBadge, StrengthValue, strengthNote, useCoinWeek } from "./CoinStrength";
import { kaching } from "@/lib/sound";
import { progression } from "@/lib/progressionStore";
import { announce } from "./MomentCard";
import { islanderMoment } from "@/lib/moments";
import type { PlayerLook } from "@/content/playerLook";
import { PLAYERS, STARTERS, charArt, charKey, charHp, charOf, charPrice, milestoneText, ownsChar, type MilestoneFacts, type PlayerChar } from "@/content/players";
import { TactileButton } from "@/components/ui";
import { powerOf } from "@/content/powers";
import { CharacterSheet } from "./CharacterSheet";

/** Milestone facts from the save; null without a campaign (onboarding: starters only). Lives in lib/moments. */
export { milestoneFacts } from "@/lib/moments";

type Sort = "rarity" | "strength" | "coin" | "price";
const SORTS: { id: Sort; label: string }[] = [
  { id: "rarity", label: "Rarity" },
  { id: "strength", label: "Strength" },
  { id: "coin", label: "Coin" },
  { id: "price", label: "Price" },
];

/** Rarity stars: one per tier, starters get one. */
function Stars({ tier }: { tier: number }) {
  const n = tier + 1;
  return (
    <span className="coll-stars" aria-label={`Rarity ${n} of 4`}>
      {"★".repeat(n)}
    </span>
  );
}

export function CharacterPicker({
  look,
  onChange,
  owned = [],
  balance = 0,
  facts = null,
  startersOnly = false,
  title = "Your character",
  nav = false,
}: {
  look: PlayerLook;
  onChange: (l: PlayerLook) => void;
  /** Owned ledger ids; buying needs a balance. Without them (onboarding) only the starters show. */
  owned?: string[];
  balance?: number;
  facts?: MilestoneFacts | null;
  startersOnly?: boolean;
  title?: string;
  /** The two big Map and Shop buttons under the grid (Me screen). */
  nav?: boolean;
}) {
  const current = charOf(look);
  const [pick, setPick] = useState<PlayerChar>(current);
  // Picking islanders spends $TOPIA, so the shop song plays here (owner 2026-12-14); onboarding's free starters don't.
  useEffect(() => (startersOnly ? undefined : holdShopMusic()), [startersOnly]);
  const week = useCoinWeek();
  const now = new Date();
  const strength = (c: PlayerChar) => strengthOf(c.id, week ?? null, now);
  const [note, setNote] = useState<string | null>(null);
  const [sheet, setSheet] = useState<PlayerChar | null>(null);
  const [ownedOnly, setOwnedOnly] = useState(false);
  const [sort, setSort] = useState<Sort>("rarity");
  const [help, setHelp] = useState(false);
  const showRef = useRef<HTMLElement>(null);

  const choose = (c: PlayerChar) => onChange({ ...look, base: c.base, character: c.id });
  const unlock = (c: PlayerChar) => {
    if (progression.buy(charKey(c.id), charPrice(c))) {
      kaching();
      choose(c);
      setPick(c);
      setNote(`${c.name} unlocked. You're playing as ${c.name} now.`);
      announce([islanderMoment(c)]);
      return true;
    }
    return false;
  };

  const all = startersOnly ? STARTERS : PLAYERS;
  const has = (c: PlayerChar) => ownsChar(owned, c, facts);
  const ownedCount = all.filter(has).length;
  const list = useMemo(() => {
    const at = new Date();
    const mult = (c: PlayerChar) => strengthOf(c.id, week ?? null, at).mult;
    const sym = (c: PlayerChar) => strengthOf(c.id, null, at).coin?.symbol ?? "";
    const by: Record<Sort, (a: PlayerChar, b: PlayerChar) => number> = {
      rarity: (a, b) => b.tier - a.tier,
      strength: (a, b) => mult(b) - mult(a),
      coin: (a, b) => sym(a).localeCompare(sym(b)),
      // Earned-only characters have no price: they go last.
      price: (a, b) => (a.earned ? 1e9 : charPrice(a)) - (b.earned ? 1e9 : charPrice(b)),
    };
    const rows = all.filter((c) => !ownedOnly || ownsChar(owned, c, facts));
    // Yours first, then the rest, each in the chosen order.
    const mine = (c: PlayerChar) => (ownsChar(owned, c, facts) ? 0 : 1);
    return [...rows].sort((a, b) => mine(a) - mine(b) || by[sort](a, b) || PLAYERS.indexOf(a) - PLAYERS.indexOf(b));
  }, [all, ownedOnly, owned, facts, sort, week]);

  const own = has(pick);
  const isYou = pick.id === current.id;
  const s = strength(pick);
  const power = startersOnly ? undefined : powerOf(pick.id);

  const tap = (c: PlayerChar) => {
    setPick(c);
    setNote(null);
    if (startersOnly) return choose(c);
    if (!has(c)) return setSheet(c);
    showRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  return (
    <div className={`coll${startersOnly ? " coll--starters" : ""}`}>
      <section className={`coll__show coll__show--t${pick.tier}`} ref={showRef} aria-live="polite">
        <div className="coll__stage">
          <span className="coll__spot" aria-hidden />
          {startersOnly ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="coll__big" src={charArt(pick)} alt={`${pick.name}, ${pick.style.toLowerCase()}`} />
          ) : (
            <button type="button" className="coll__bigbtn" onClick={() => setSheet(pick)} aria-label={`${pick.name}: details`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className={`coll__big${own ? "" : " is-locked"}`} src={charArt(pick)} alt="" />
            </button>
          )}
          {isYou && <span className="coll__inplay">In play</span>}
          {!isYou && own && (
            <TactileButton tone="primary" className="coll__act" onClick={() => { choose(pick); setNote(null); }}>
              Play as {pick.name}
            </TactileButton>
          )}
          {!own && !pick.earned && (
            <TactileButton tone="primary" className="coll__act" onClick={() => setSheet(pick)} aria-label={`Unlock ${pick.name} for ${charPrice(pick)} $TOPIA`}>
              <span className="topia-coin" aria-hidden /> {charPrice(pick).toLocaleString("en-US")}
            </TactileButton>
          )}
        </div>
        <div className="coll__info">
          <p className="coll__eyebrow">
            <Stars tier={pick.tier} /> <span>{title}</span>
          </p>
          <b className="coll__name">{pick.name}</b>
          <p className="coll__what">
            {pick.style} · {pick.earned ? "Crew" : "Islander"}
          </p>
          <dl className="coll__rows">
            {s.coin && (
              <div>
                <dt className="coll-tag coll-tag--sun">Coin</dt>
                <dd>
                  <CoinBadge s={s} />
                </dd>
              </div>
            )}
            {s.coin && (
              <div>
                <dt className="coll-tag coll-tag--mint">Strength</dt>
                <dd>
                  <StrengthValue s={s} />
                </dd>
              </div>
            )}
            <div>
              <dt className="coll-tag coll-tag--coral">Arena HP</dt>
              <dd>{boosted(charHp(pick), s).toLocaleString("en-US")}</dd>
            </div>
            {power && (
              <div>
                <dt className="coll-tag coll-tag--purple">Power</dt>
                <dd>{power.name}</dd>
              </div>
            )}
          </dl>
          {s.coin && <p className="coll__note">{strengthNote(s)}</p>}
          {!own && pick.milestone && <p className="coll__note">{milestoneText(pick.milestone)}.</p>}
          {!own && !pick.earned && balance < charPrice(pick) && <p className="coll__note">You need {(charPrice(pick) - balance).toLocaleString("en-US")} more $TOPIA.</p>}
          {note && (
            <p className="shop__ok" role="status">
              {note}
            </p>
          )}
        </div>
      </section>

      {!startersOnly && (
        <div className="coll__bar">
          <label className="coll__owned">
            <input type="checkbox" checked={ownedOnly} onChange={(e) => setOwnedOnly(e.target.checked)} />
            <span>
              Owned <b>{ownedCount}/{all.length}</b>
            </span>
          </label>
          <button type="button" className="coll__help" aria-label="What is this?" aria-expanded={help} aria-controls="coll-help" onClick={() => setHelp((h) => !h)}>
            ?
          </button>
          <div className="coll__sorts" role="group" aria-label="Sort by">
            {SORTS.map((o) => (
              <button key={o.id} type="button" className={`coll__sort${sort === o.id ? " is-on" : ""}`} aria-pressed={sort === o.id} onClick={() => setSort(o.id)}>
                {o.label}
              </button>
            ))}
          </div>
          {help && (
            <p id="coll-help" className="coll__helptext">
              The characters you have. Two are free. Unlock the rest with $TOPIA from missions, or by reaching their milestone. Strength follows each character&apos;s coin today on CoinGecko.
            </p>
          )}
        </div>
      )}

      <ul className="coll__grid" role="listbox" aria-label="Characters">
        {list.map((c) => {
          const mine = has(c);
          const you = current.id === c.id;
          return (
            <li key={c.id}>
              <button
                type="button"
                role="option"
                aria-selected={pick.id === c.id}
                aria-label={`${c.name}${you ? ", in play" : mine ? "" : c.earned ? ", earned later" : `, locked, ${charPrice(c)} $TOPIA`}`}
                className={`coll-card coll-card--t${c.tier}${pick.id === c.id ? " is-on" : ""}${mine ? "" : " is-locked"}`}
                onClick={() => tap(c)}
              >
                <Stars tier={c.tier} />
                {you && <span className="coll-card__inplay">In play</span>}
                {mine ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="coll-card__art" src={charArt(c)} alt="" loading="lazy" />
                ) : (
                  <span className="coll-card__art coll-card__shadow" style={{ ["--art" as string]: `url("${charArt(c)}")` }} aria-hidden>
                  </span>
                )}
                <span className="coll-card__name">{c.name}</span>
                {!mine && (
                  <span className="coll-card__price">
                    {c.earned ? (
                      "Earned"
                    ) : (
                      <>
                        <span className="topia-coin" aria-hidden /> {charPrice(c).toLocaleString("en-US")}
                      </>
                    )}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {nav && (
        <div className="coll__nav">
          <Link href="/play/map" className="coll__navbtn coll__navbtn--map">
            Map
          </Link>
          <Link href="/play/shop" className="coll__navbtn coll__navbtn--shop">
            Shop
          </Link>
        </div>
      )}

      {sheet && (
        <CharacterSheet
          c={sheet}
          own={has(sheet)}
          isYou={sheet.id === current.id}
          balance={balance}
          onUnlock={() => unlock(sheet) && setSheet(null)}
          onPlay={() => {
            choose(sheet);
            setSheet(null);
          }}
          onClose={() => setSheet(null)}
        />
      )}
    </div>
  );
}
