"use client";
// A character's sheet (owner 2026-12-13): tap any character, locked or not, to see who they are, their CoinGecko
// superpower with a live sample of its card right now, their perk, and how to unlock them. "Battle them in the
// Arena" lets you try them as an opponent first. $TOPIA is game money only.
import Link from "next/link";
import { boosted } from "@/content/charCoins";
import { moveOf } from "@/lib/battleMoves";
import { CoinBadge, StrengthLine, useStrength } from "./CoinStrength";
import { useEffect, useRef } from "react";
import { PERKS, powerOf } from "@/content/powers";
import { charArt, charHp, charPrice, milestoneText, type PlayerChar } from "@/content/players";
import { ARENA_READY } from "@/lib/arena";
import { TactileButton } from "@/components/ui";
import { PowerCardView, usePowerCard } from "./PowerCardView";
import { CoinChart } from "./CoinChart";

export function CharacterSheet({
  c,
  own,
  isYou,
  balance,
  onUnlock,
  onPlay,
  onClose,
}: {
  c: PlayerChar;
  own: boolean;
  isYou: boolean;
  balance: number;
  onUnlock: () => void;
  onPlay: () => void;
  onClose: () => void;
}) {
  const power = powerOf(c.id);
  const strength = useStrength(c.id);
  const move = moveOf(c.id);
  // A live sample of the card on Solana (per-coin powers) or the whole market. Missions-only powers aren't sampled.
  const sample = usePowerCard(power, "solana", !!power && !power.missionOnly);
  const price = charPrice(c);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    // No close() on cleanup: it fires the dialog's close event, which would unmount the sheet (React runs effects twice in dev).
    if (d && !d.open) d.showModal();
  }, []);

  return (
    <dialog ref={ref} className="csheet" aria-label={`${c.name}'s sheet`} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <div className="csheet__body">
        <button type="button" className="csheet__close" onClick={onClose} aria-label="Close">
          ×
        </button>
        <div className="csheet__head">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="csheet__art" src={charArt(c)} alt={`${c.name}, ${c.style.toLowerCase()}`} />
          <div className="csheet__who">
            <span className="csheet__tier">{c.tier === 0 ? "Free starter" : c.earned ? "Earned" : `Tier ${c.tier}`}</span>
            {move?.healer && <span className="healer-tag">Healer</span>}
            <b className="csheet__name">{c.name}</b>
            <p className="csheet__style">{c.style}</p>
            <p className="csheet__hp">
              <CoinBadge s={strength} /> {boosted(charHp(c), strength).toLocaleString("en-US")} HP in the Arena today
            </p>
          </div>
        </div>

        <section className="csheet__block csheet__coin">
          <p className="csheet__label">Linked coin</p>
          <StrengthLine s={strength} />
          {strength.coin && <CoinChart coinId={strength.coin.id} symbol={strength.coin.symbol} name={strength.coin.name} />}
          <p className="csheet__note">Game stats follow the coin&apos;s last 24 hours. Not financial advice.</p>
        </section>

        <section className="csheet__block">
          <p className="csheet__label">Superpower</p>
          {power ? (
            <>
              <b className="csheet__power">{power.name}</b>
              {move && (
                <p className="csheet__inbattle">
                  In battle: <b>{move.short}</b> <small>(once a fight)</small>
                </p>
              )}
              <p className="csheet__what">{power.what}</p>
              {power.missionOnly ? (
                <p className="csheet__note">Works inside missions only, as a spot-the-risk exercise.</p>
              ) : sample.card ? (
                <div className="csheet__sample">
                  <p className="csheet__note">Live sample, right now:</p>
                  <PowerCardView card={sample.card} power={power} compact />
                </div>
              ) : sample.failed ? (
                <p className="csheet__note">No signal from CoinGecko right now, so no sample. We never make numbers up.</p>
              ) : (
                <p className="csheet__note">Reading CoinGecko…</p>
              )}
            </>
          ) : (
            <p className="csheet__what">No power. Unlock a character to get one.</p>
          )}
        </section>

        {PERKS[c.id] && (
          <section className="csheet__block">
            <p className="csheet__label">
              Perk <small>coming soon</small>
            </p>
            <p className="csheet__what">{PERKS[c.id]}</p>
          </section>
        )}

        <div className="csheet__actions">
          {isYou ? (
            <p className="csheet__note">This is you.</p>
          ) : own ? (
            <TactileButton tone="mint" onClick={onPlay}>
              Play as {c.name}
            </TactileButton>
          ) : c.earned ? (
            // Earned characters are never sold: only the story unlocks them.
            c.milestone && <p className="csheet__note">{milestoneText(c.milestone)}.</p>
          ) : (
            <>
              <TactileButton tone="mint" disabled={balance < price} aria-label={`Unlock ${c.name} for ${price} $TOPIA`} onClick={onUnlock}>
                Unlock · <span className="topia-coin" aria-hidden /> {price.toLocaleString("en-US")}
              </TactileButton>
              {balance < price && <p className="csheet__note">You need {(price - balance).toLocaleString("en-US")} more $TOPIA. Clear a mission or beat the Daily Rival to earn it.</p>}
              {c.milestone && <p className="csheet__note">{milestoneText(c.milestone)}.</p>}
            </>
          )}
          {ARENA_READY && (
            <Link className="ui-btn ui-btn--ghost csheet__battle" href={`/play/arena?mode=islanders&foe=${c.id}`}>
              Battle {c.name} in the Arena
            </Link>
          )}
        </div>
      </div>
    </dialog>
  );
}
