"use client";
// The Arena, easy to reach (owner 2026-12-13: "hard to reach where it is"): one big card on Home right under the
// market strip, and the same card as a wide banner at the top of the Map. One tap opens the Arena hub.
import Link from "next/link";
import type { CampaignIndex } from "@/lib/campaign/types";
import { computeUnlocks } from "@/lib/campaign/unlocks";
import type { ProgressionState } from "@/lib/progression";
import { rivalDay } from "@/lib/progressionStore";
import { readTopia } from "@/lib/topia";
import { ARENA_MENTORS } from "@/lib/arena";
import { MENTORS } from "@/content/mentors";

/** One line of Arena status: the next mentor to beat (else a rematch), and whether today's Rival is waiting. */
export function arenaStatus(campaign: CampaignIndex, p: ProgressionState): { line: string; rival: boolean } {
  const u = computeUnlocks(campaign, p);
  const owned = readTopia(p.topia).owned;
  const open = ARENA_MENTORS.filter((m) => u.worlds[m.world] === "open" || u.worlds[m.world] === "complete");
  const next = open.find((m) => !owned.includes(m.gear.id));
  const name = (w: string) => MENTORS[w]?.name ?? "A mentor";
  const rival = !p.rival[rivalDay()];
  const line = next ? `${name(next.world)} is ready to fight` : open.length ? "Every open mentor beaten · rematch any time" : "Quiz battles on real market data";
  return { line: rival ? `${line} · Daily Rival ready` : line, rival };
}

export function ArenaCard({ campaign, p, where }: { campaign: CampaignIndex; p: ProgressionState; where: "home" | "map" }) {
  const s = arenaStatus(campaign, p);
  return (
    <Link href="/play/arena" className={`arena-card arena-card--${where}`}>
      {/* Crop of the arena scene (creator-heads 4df966a3, image QC pass). */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="arena-card__art" src="/art/flat/arena/arena_tile.webp" alt="" aria-hidden />
      <span className="arena-card__text">
        <span className="arena-card__tag">{where === "map" ? "Landmark" : "Quiz battles"}</span>
        <b className="arena-card__title">Arena</b>
        <span className="arena-card__status">
          {s.line}
          {s.rival && <i className="arena-card__dot" role="status" aria-label="Today's Rival challenge is waiting" />}
        </span>
      </span>
      <span className="arena-card__go" aria-hidden>
        Enter
      </span>
    </Link>
  );
}
