"use client";
// The Topia shop (owner, 2026-12-11: "Earn it by playing"). $TOPIA is earned in the game only:
// chests come from the first mission of the day, the Daily Rival and CoinGecko Challenges; coins from missions.
// Nothing here costs real money. Chests and the streak freeze only: clothes and the Daily Quest were cut
// (owner 2026-12-14; old shop in archive/cuts_2026-12-14). Characters live in the collection on Me only
// (owner 2026-12-14: they repeated here); the shop links to it. Shop with characters: archive/shop_characters_2026-12-14.
import { useEffect, useState } from "react";
import { holdShopMusic } from "@/lib/music";
import type { CampaignIndex } from "@/lib/campaign/types";
import { progression } from "@/lib/progressionStore";
import { CHESTS, CUT_RULE, EARN_RULES, STREAK_FREEZE, readTopia, unopened, type ChestSize } from "@/lib/topia";
import { ShareOnX } from "./ShareOnX";
import Link from "next/link";
import { TactileButton } from "@/components/ui";
import { Highlight } from "@/components/ui/kit";
import { Hud, PlayShell } from "./PlayShell";

/** Chests you can win. The Palm basket is back as the first mission of the day (owner 2026-12-14). */
const SIZES: ChestSize[] = ["small", "medium", "large"];
const WIN: Record<ChestSize, string> = { small: "Win: first mission of the day", medium: "Win: beat the Rival", large: "Win: CoinGecko Challenge" };

function Coin() {
  return <span className="topia-coin" aria-hidden />;
}

export function ShopScreen({ campaign }: { campaign: CampaignIndex }) {
  const [opened, setOpened] = useState<{ id: string; size: ChestSize; topia: number } | null>(null);
  const [bought, setBought] = useState(false);
  // The shop has its own song (owner 2026-12-14), crossfading with the learning song.
  useEffect(() => holdShopMusic(), []);
  return (
    <PlayShell tone="twilight" tab="shop">
      {(p) => {
        const t = readTopia(p.topia);
        const waiting = unopened(t);
        return (
          <>
            <Hud p={p} campaign={campaign} />
            <div className="shop">
              <div className="shop__balance" aria-label={`${t.balance} $TOPIA`}>
                <Coin />
                <b>{t.balance.toLocaleString("en-US")}</b>
                <span>$TOPIA</span>
              </div>
              <h1 className="territory__title">
                Topia <Highlight>shop</Highlight>
              </h1>
              <p className="shop__lead">Earn $TOPIA by playing, then spend it on the island. It&apos;s the island&apos;s game money: you can&apos;t buy it, and it isn&apos;t worth real money.</p>

              {opened && (
                <section className="shop__opened" role="status">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={CHESTS[opened.size].open} alt={`${CHESTS[opened.size].name}, open`} />
                  <p>
                    <b>+{opened.topia} $TOPIA</b> from your {CHESTS[opened.size].name}!
                  </p>
                  <TactileButton onClick={() => setOpened(null)}>Nice</TactileButton>
                </section>
              )}

              <h2 className="shop__h">{waiting.length ? `Chests to open (${waiting.length})` : "Chests you can win"}</h2>
              {!waiting.length && <p className="shop__note">Chests are won, not bought. Each one holds the $TOPIA shown.</p>}
              {waiting.length ? (
                <ul className="shop__chests">
                  {waiting.map((c) => (
                    <li key={c.id} className={`shop__chest shop__chest--${c.size}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={CHESTS[c.size].closed} alt="" />
                      <b>{CHESTS[c.size].name}</b>
                      <span>
                        <Coin /> {CHESTS[c.size].topia}
                      </span>
                      <TactileButton tone="mint" onClick={() => setOpened({ id: c.id, size: c.size, topia: progression.openChest(c.id) })}>
                        Open
                      </TactileButton>
                    </li>
                  ))}
                </ul>
              ) : (
                <ul className="shop__chests">
                  {SIZES.map((s) => (
                    <li key={s} className={`shop__chest shop__chest--${s} is-locked`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={CHESTS[s].closed} alt="" />
                      <b>{CHESTS[s].name}</b>
                      <span>
                        <Coin /> {CHESTS[s].topia}
                      </span>
                      <small>{WIN[s]}</small>
                    </li>
                  ))}
                </ul>
              )}

              <section className="shop__earn" aria-labelledby="earn-h">
                <h2 id="earn-h" className="shop__h">How to earn $TOPIA</h2>
                <ul>
                  {EARN_RULES.map((r) => (
                    <li key={r.what}>
                      <span>{r.what}</span>
                      <b>{r.get}</b>
                    </li>
                  ))}
                </ul>
                <p className="shop__cut">{CUT_RULE}</p>
                <ShareOnX />
              </section>

              <section className="shop__store" aria-labelledby="store-h">
                <h2 id="store-h" className="shop__h">
                  Island <Highlight>store</Highlight>
                </h2>
                <div className="shop__item">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="shop__item-icon" src="/art/flat/shop/streak_freeze.webp" alt="" aria-hidden width={256} height={256} />
                  <div>
                    <b>Streak freeze</b>
                    <p>Miss a day and your streak stays alive. Used up automatically. You hold {t.freezes} of {STREAK_FREEZE.max}.</p>
                    {bought && <p className="shop__ok" role="status">Bought! Your streak is covered for one missed day.</p>}
                  </div>
                  <TactileButton
                    tone="mint"
                    disabled={t.balance < STREAK_FREEZE.price || t.freezes >= STREAK_FREEZE.max}
                    onClick={() => setBought(progression.buyFreeze())}
                  >
                    <Coin /> {STREAK_FREEZE.price}
                  </TactileButton>
                </div>
                {t.balance < STREAK_FREEZE.price && t.freezes < STREAK_FREEZE.max && <p className="shop__note">You need {STREAK_FREEZE.price - t.balance} more $TOPIA. Clear a mission to earn it.</p>}
                <Link href="/play/me#collection" className="shop__item shop__chars" id="characters">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="shop__item-icon" src="/brand/topia-coin.webp" alt="" aria-hidden width={256} height={256} />
                  <div>
                    <b>Characters</b>
                    <p>Unlock them in your collection, on Me.</p>
                  </div>
                  <span className="shop__chars-go" aria-hidden>→</span>
                </Link>
              </section>
            </div>
          </>
        );
      }}
    </PlayShell>
  );
}
