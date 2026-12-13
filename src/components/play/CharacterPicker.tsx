"use client";
// Pick your character (owner 2026-12-13): two free starters, the rest unlocked with $TOPIA or a
// milestone (content/players.ts). Replaces the layered creator once CAST_READY. $TOPIA is game money only.
import { useState } from "react";
import { boosted, strengthOf } from "@/content/charCoins";
import { CoinBadge, StrengthValue, strengthNote, useCoinWeek } from "./CoinStrength";
import { moveOf } from "@/lib/battleMoves";
import { kaching } from "@/lib/sound";
import { progression } from "@/lib/progressionStore";
import type { ProgressionState } from "@/lib/progression";
import type { CampaignIndex } from "@/lib/campaign/types";
import { worldComplete } from "@/lib/campaign/unlocks";
import { villainsBeaten } from "@/lib/arena";
import { readTopia } from "@/lib/topia";
import type { PlayerLook } from "@/content/playerLook";
import { PLAYERS, STARTERS, charArt, charKey, charHp, charOf, charPrice, milestoneText, ownsChar, type MilestoneFacts, type PlayerChar } from "@/content/players";
import { TactileButton } from "@/components/ui";
import { powerOf } from "@/content/powers";
import { CharacterSheet } from "./CharacterSheet";

/** Milestone facts from the save; null when the screen has no campaign (onboarding: starters only). */
export function milestoneFacts(campaign: CampaignIndex | null, p: ProgressionState): MilestoneFacts | null {
  if (!campaign) return null;
  return {
    worldsDone: campaign.worlds.filter((w) => worldComplete(w, p)).map((w) => w.num),
    rivalWins: Object.values(p.rival).filter((r) => r.outcome === "win").length,
    councilBeaten: villainsBeaten(readTopia(p.topia)).includes("mastermind"),
  };
}

export function CharacterPicker({
  look,
  onChange,
  owned = [],
  balance = 0,
  facts = null,
  startersOnly = false,
  title = "Your character",
}: {
  look: PlayerLook;
  onChange: (l: PlayerLook) => void;
  /** Owned ledger ids; buying needs a balance. Without them (onboarding) only the starters show. */
  owned?: string[];
  balance?: number;
  facts?: MilestoneFacts | null;
  startersOnly?: boolean;
  title?: string;
}) {
  const current = charOf(look);
  const [pick, setPick] = useState<PlayerChar>(current);
  const week = useCoinWeek();
  const now = new Date();
  const strength = (c: PlayerChar) => strengthOf(c.id, week ?? null, now);
  const [note, setNote] = useState<string | null>(null);
  // The sheet for the tapped character (not during onboarding, where only the starters show).
  const [sheet, setSheet] = useState<PlayerChar | null>(null);
  const unlock = (c: PlayerChar) => {
    if (progression.buy(charKey(c.id), charPrice(c))) {
      kaching();
      choose(c);
      setPick(c);
      setNote(`${c.name} unlocked. You're playing as ${c.name} now.`);
      return true;
    }
    return false;
  };
  const list = startersOnly ? STARTERS : PLAYERS;
  const own = ownsChar(owned, pick, facts);
  const price = charPrice(pick);
  const choose = (c: PlayerChar) => onChange({ ...look, base: c.base, character: c.id });

  return (
    <div className="pchar">
      <div className="pchar__stage">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="pchar__big" src={charArt(pick)} alt={`${pick.name}, ${pick.style.toLowerCase()}`} />
        <div className="pchar__panel" aria-live="polite">
          <p className="pchar__eyebrow">{title}</p>
          <b className="pchar__name">{pick.name}</b>
          <p className="pchar__style">{pick.style}</p>
          {/* Two stats, same size, label left and value right, so neither shouts over the other. */}
          <dl className="pchar__stats">
            <dt>Coin</dt>
            <dd>
              <CoinBadge s={strength(pick)} />
            </dd>
            <dt>Strength</dt>
            <dd>
              <StrengthValue s={strength(pick)} />
            </dd>
            <dt>Arena HP</dt>
            <dd>{boosted(charHp(pick), strength(pick)).toLocaleString("en-US")}</dd>
          </dl>
          <p className="pchar__note">{strengthNote(strength(pick))}</p>
          {note && <p className="shop__ok" role="status">{note}</p>}
          {pick.id === current.id ? (
            <p className="pchar__hint">This is you.</p>
          ) : own ? (
            <TactileButton tone="mint" onClick={() => { choose(pick); setNote(null); }}>
              Play as {pick.name}
            </TactileButton>
          ) : pick.earned ? (
            // Earned characters are never sold: only the story unlocks them.
            pick.milestone && <p className="pchar__hint">{milestoneText(pick.milestone)}.</p>
          ) : (
            <>
              <TactileButton
                tone="mint"
                disabled={balance < price}
                aria-label={`Unlock ${pick.name} for ${price} $TOPIA`}
                onClick={() => {
                  if (progression.buy(charKey(pick.id), price)) {
                    choose(pick);
                    setNote(`${pick.name} unlocked. You're playing as ${pick.name} now.`);
                  }
                }}
              >
                <span className="topia-coin" aria-hidden /> {price}
              </TactileButton>
              {balance < price && <p className="pchar__hint">You need {price - balance} more $TOPIA.</p>}
              {pick.milestone && <p className="pchar__hint">{milestoneText(pick.milestone)}.</p>}
            </>
          )}
        </div>
      </div>

      <ul className="pchar__grid" role="listbox" aria-label="Characters">
        {list.map((c) => {
          const has = ownsChar(owned, c, facts);
          return (
            <li key={c.id}>
              <button
                type="button"
                role="option"
                aria-selected={pick.id === c.id}
                className={`pchar__card${pick.id === c.id ? " is-on" : ""}${has ? "" : " is-locked"}${current.id === c.id ? " is-you" : ""}`}
                onClick={() => { setPick(c); setNote(null); if (startersOnly) choose(c); else setSheet(c); }}
              >
                {/* Same rows on every card, in the same order: art, name, coin, strength, power, price. */}
                <span className="pchar__card-art">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={charArt(c)} alt="" loading="lazy" />
                  {moveOf(c.id)?.healer && <span className="healer-tag pchar__card-healer">Healer</span>}
                </span>
                <span className="pchar__card-name">{c.name}</span>
                <span className="pchar__card-coin">
                  <CoinBadge s={strength(c)} />
                </span>
                <span className="pchar__card-str">
                  <StrengthValue s={strength(c)} />
                </span>
                {!startersOnly && <span className="pchar__card-power">{powerOf(c.id)?.name ?? "No power"}</span>}
                <span className="pchar__card-tag">
                  {current.id === c.id ? "You" : has ? (c.tier === 0 ? "Free" : c.earned ? "Earned" : "Unlocked") : c.earned ? "Earned later" : <><span className="topia-coin" aria-hidden /> {charPrice(c)}</>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {sheet && (
        <CharacterSheet
          c={sheet}
          own={ownsChar(owned, sheet, facts)}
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
