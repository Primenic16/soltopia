"use client";
// The Topia shop (owner, 2026-12-11: "Earn it by playing"). $TOPIA is earned in the game only:
// chests come from the Daily Quest, the Daily Rival and CoinGecko Challenges, coins from missions.
// Nothing here costs real money. Clothes come once their art is approved (design session).
import { useState } from "react";
import Link from "next/link";
import type { CampaignIndex } from "@/lib/campaign/types";
import { progression } from "@/lib/progressionStore";
import { CHESTS, CUT_RULE, EARN_RULES, readTopia, unopened, type ChestSize } from "@/lib/topia";
import { DEFAULT_LOOK, type PlayerLook } from "@/content/playerLook";
import { PlayerFigure } from "@/components/PlayerFigure";
import { TactileButton } from "@/components/ui";
import { Highlight } from "@/components/ui/kit";
import { Hud, PlayShell } from "./PlayShell";

const SIZES: ChestSize[] = ["small", "medium", "large"];

function Coin() {
  return <span className="topia-coin" aria-hidden />;
}

export function ShopScreen({ campaign }: { campaign: CampaignIndex }) {
  const [opened, setOpened] = useState<{ id: string; size: ChestSize; topia: number } | null>(null);
  return (
    <PlayShell tone="twilight" tab="home">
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

              <h2 className="shop__h">{waiting.length ? `Chests to open (${waiting.length})` : "Chests"}</h2>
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
                      <small>{s === "small" ? "Daily Quest" : s === "medium" ? "Win the Daily Rival" : "CoinGecko Challenge"}</small>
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
                <div className="shop__go">
                  <Link className="ui-btn ui-btn--mint" href="/play/quest">Daily Quest</Link>
                  <Link className="ui-btn" href="/play/rival">Daily Rival</Link>
                </div>
              </section>

              <section className="shop__store" aria-labelledby="store-h">
                <h2 id="store-h" className="shop__h">
                  Island <Highlight>store</Highlight>
                </h2>
                <div className="shop__store-row">
                  <PlayerFigure look={look} className="shop__fig" />
                  <div className="shop__soon">
                    <b>New clothes are on the way</b>
                    <p>Island shirts, surf sets and hoodies are being drawn for your character. Save your $TOPIA: they&apos;ll be sold here.</p>
                    <Link className="cast-link" href="/play/cast">Change your look →</Link>
                  </div>
                </div>
              </section>
            </div>
          </>
        );
      }}
    </PlayShell>
  );
}
