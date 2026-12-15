"use client";
// Me: your character first (the one character maker, saved as you change it), then the Arena, settings and the shop. All character unlocks happen here.
import Link from "next/link";
import type { CampaignIndex } from "@/lib/campaign/types";
import { progression } from "@/lib/progressionStore";
import { ArtSlot } from "@/components/ui";
import { Hud, PlayShell } from "./PlayShell";
import { readTopia } from "@/lib/topia";
import { currentLook } from "./Creator";
import { ShareOnX } from "./ShareOnX";
import { ARENA_READY } from "@/lib/arena";
import { CharacterPicker, milestoneFacts } from "./CharacterPicker";

export function MeScreen({ campaign }: { campaign: CampaignIndex }) {
  return (
    <PlayShell tone="twilight" tab="me">
      {(p) => (
        <>
          <Hud p={p} campaign={campaign} />
          <div className="cast me">
            <p className="territory__eyebrow">Me</p>
            <h1 className="territory__title">Your character</h1>
            <section className="cast__you" id="collection" aria-label="Your characters">
              <CharacterPicker look={currentLook(p)} owned={readTopia(p.topia).owned} balance={readTopia(p.topia).balance} facts={milestoneFacts(campaign, p)} onChange={(l) => progression.setProfile({ look: l })} title={p.profile.name ?? "You"} nav />
            </section>
            <ShareOnX className="me__share" />
            <nav className="me__links" aria-label="More">
              {ARENA_READY && (
                <Link href="/play/arena" className="me__link">
                  <ArtSlot id="flat.ellie.face" className="me__link-art" decorative />
                  <span><b>Arena</b><small>Quiz battles against the mentors for $TOPIA and gear</small></span>
                </Link>
              )}
              <Link href="/play/sollie" className="me__link">
                <ArtSlot id="sollie.idle" className="me__link-art" decorative />
                <span><b>Settings</b><small>Roast level, age, your rival, badges, your save</small></span>
              </Link>
              <Link href="/play/shop" className="me__link">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/brand/topia-coin.webp" alt="" className="me__link-art" />
                <span><b>Topia shop</b><small>Open chests, get a streak freeze</small></span>
              </Link>
            </nav>
          </div>
        </>
      )}
    </PlayShell>
  );
}
