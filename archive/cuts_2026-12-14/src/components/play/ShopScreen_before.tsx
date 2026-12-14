"use client";
// The Topia shop (owner, 2026-12-11: "Earn it by playing"). $TOPIA is earned in the game only:
// chests come from the Daily Quest, the Daily Rival and CoinGecko Challenges, coins from missions.
// Nothing here costs real money. Clothes (designer ee99086) are bought here and worn in the creator.
import { useEffect, useState } from "react";
import { holdShopMusic } from "@/lib/music";
import Link from "next/link";
import type { CampaignIndex } from "@/lib/campaign/types";
import { progression } from "@/lib/progressionStore";
import { CHESTS, CUT_RULE, EARN_RULES, STREAK_FREEZE, readTopia, unopened, type ChestSize } from "@/lib/topia";
import { CLOTHES, clothesKey, DEFAULT_LOOK, type PlayerLook } from "@/content/playerLook";
import { PlayerFigure } from "@/components/PlayerFigure";
import { OUTFITS_READY } from "@/content/outfits";
import { ClothesShop } from "./ClothesShop";
import { ShareOnX } from "./ShareOnX";
import { CAST_READY } from "@/content/players";
import { CharacterPicker, milestoneFacts } from "./CharacterPicker";
import { TactileButton } from "@/components/ui";
import { Highlight } from "@/components/ui/kit";
import { Hud, PlayShell } from "./PlayShell";

const SIZES: ChestSize[] = ["small", "medium", "large"];

function Coin() {
  return <span className="topia-coin" aria-hidden />;
}

export function ShopScreen({ campaign }: { campaign: CampaignIndex }) {
  const [opened, setOpened] = useState<{ id: string; size: ChestSize; topia: number } | null>(null);
  const [bought, setBought] = useState(false);
  const [boughtClothes, setBoughtClothes] = useState<string | null>(null);
  // The shop has its own song (owner 2026-12-14), crossfading with the learning song.
  useEffect(() => holdShopMusic(), []);
  return (
    <PlayShell tone="twilight" tab="shop">
      {(p) => {
        const t = readTopia(p.topia);
        const waiting = unopened(t);
        const look: PlayerLook = p.profile.look ?? DEFAULT_LOOK[p.profile.gender === "male" ? "male" : "female"];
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
                      <small>{s === "small" ? "Win: Daily Quest" : s === "medium" ? "Win: beat the Rival" : "Win: CoinGecko Challenge"}</small>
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
                <div className="shop__go">
                  <Link className="ui-btn ui-btn--mint" href="/play/quest">Daily Quest</Link>
                  <Link className="ui-btn" href="/play/rival">Daily Rival</Link>
                </div>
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
                {CAST_READY ? (
                  <>
                    <h3 id="characters" className="shop__h shop__h--sub">Characters</h3>
                    <CharacterPicker look={look} owned={t.owned} balance={t.balance} facts={milestoneFacts(campaign, p)} onChange={(l) => progression.setProfile({ look: l })} title="Unlock a character" />
                  </>
                ) : (<>
                <h3 id="clothes" className="shop__h shop__h--sub">Clothes</h3>
                {OUTFITS_READY ? (
                  <ClothesShop look={look} topia={t} />
                ) : (
                  <>
                <div className="shop__store-row">
                  <PlayerFigure look={look} className="shop__fig" />
                  <ul className="shop__clothes">
                    {CLOTHES.map((c) => {
                      const own = t.owned.includes(clothesKey(c.id));
                      const wearing = look.outfit === c.id;
                      return (
                        <li key={c.id} className="shop__item shop__item--clothes">
                          <span className="shop__clothes-tile" aria-hidden>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={c.thumb} alt="" width={512} height={512} />
                          </span>
                          <div>
                            <b>{c.label}</b>
                            <p>{c.blurb}</p>
                            {boughtClothes === c.id && <p className="shop__ok" role="status">Bought, and you&apos;re wearing it.</p>}
                          </div>
                          {own ? (
                            <TactileButton tone={wearing ? "ghost" : "mint"} disabled={wearing} onClick={() => progression.setProfile({ look: { ...look, outfit: c.id } })}>
                              {wearing ? "Wearing" : "Wear"}
                            </TactileButton>
                          ) : (
                            <TactileButton
                              tone="mint"
                              disabled={t.balance < c.price}
                              aria-label={`Buy ${c.label} for ${c.price} $TOPIA`}
                              onClick={() => {
                                if (progression.buy(clothesKey(c.id), c.price)) {
                                  progression.setProfile({ look: { ...look, outfit: c.id } });
                                  setBoughtClothes(c.id);
                                }
                              }}
                            >
                              <Coin /> {c.price}
                            </TactileButton>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
                <p className="shop__note">
                  Change outfits any time in <Link href="/play/cast">your look</Link>. More clothes are being drawn.
                </p>
                  </>
                )}
                </>)}
              </section>
            </div>
          </>
        );
      }}
    </PlayShell>
  );
}
