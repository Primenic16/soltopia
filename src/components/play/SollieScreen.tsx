"use client";
// Settings (the one settings page; sound and night mode live in the speaker button). Sollie's greeting, roast
// and age, badges, the player's name and rival, and the save. Cut 2026-12-14 (owner): the duplicate sound panel,
// "Your journey" stats, the devnet wallet, goal/experience/daily-goal prefs, the cast link.
import Link from "next/link";
import type { ReactNode } from "react";
import type { CampaignIndex } from "@/lib/campaign/types";
import { effectiveRoast, liveStreak } from "@/lib/progression";
import { progression, today } from "@/lib/progressionStore";
import { isEarned, type WorldMastery } from "@/lib/achievements";
import { ACHIEVEMENTS } from "@/content/achievements";
import { GENDERS, GOAL_LINES, ONBOARDING_COPY, ROAST } from "@/content/onboarding";
import { rivalFor } from "@/content/rivalFlirt";
import { sollieGreeting } from "@/content/sollie";
import { ArtSlot } from "@/components/ui";
import { Hud, OptionList, PlayShell } from "./PlayShell";
import { GoldMask } from "./GoldMask";
import { SavePanel } from "./SavePanel";

const RIVAL_PICK = [
  { id: "auto", label: "Match my answer", sub: "Female: Dario. Male or other: Nathalie." },
  { id: "nathalie", label: "Nathalie" },
  { id: "dario", label: "Dario" },
] as const;

export function SollieScreen({ campaign }: { campaign: CampaignIndex }) {
  const mastery: WorldMastery = Object.fromEntries(campaign.worlds.map((w) => [w.id, w.mastery?.id ?? null]));

  return (
    <PlayShell tone="twilight" tab="me">
      {(p) => {
        const streak = liveStreak(p, today());
        const cleared = Object.keys(p.missions).length;
        const level = effectiveRoast(p.profile);
        const roast = ROAST.find((r) => r.id === level)!;
        return (
          <>
            <Hud p={p} campaign={campaign} />
            <div className="companion">
              <section className="companion__hero" aria-label="Sollie">
                <ArtSlot id="sollie.idle" className="companion__art" alt="Sollie the dodo" />
                <div className="companion__bubble">
                  <p className="companion__greet">“{sollieGreeting(level, { name: p.profile.name, streak, cleared })}”</p>
                  {p.profile.goal && GOAL_LINES[p.profile.goal] && <p className="companion__goal">{GOAL_LINES[p.profile.goal]}</p>}
                </div>
              </section>

              {/* Sollie is the detective (docs/STORY.md): his case notebook is the story-progress screen. */}
              <Link className="casebook-link" href="/play/case">
                <GoldMask size={34} />
                <span>
                  <b>Case notebook</b>
                  <small>Every raider you catch gets a page. Who leaves the gold masks?</small>
                </span>
              </Link>
              <Link className="casebook-link casebook-link--story" href="/play/story">
                <span className="casebook-link__num" aria-hidden>1–6</span>
                <span>
                  <b>The story</b>
                  <small>How the raid happened, and how we catch them. Six short chapters.</small>
                </span>
              </Link>

              <section className="panel" aria-labelledby="roast-h">
                <h2 id="roast-h">Roast intensity</h2>
                <div className="segmented" role="radiogroup" aria-label="Roast intensity">
                  {ROAST.map((r) => (
                    <button key={r.id} type="button" role="radio" aria-checked={level === r.id} disabled={r.id === "savage" && p.profile.adult !== true} className={level === r.id ? "is-on" : ""} onClick={() => progression.setRoast(r.id)}>
                      {r.label}
                      {r.id === "savage" && " 18+"}
                    </button>
                  ))}
                </div>
                <p className="settings__sample">When you&apos;re wrong: “{roast.sample}”</p>
                <label className="settings__age">
                  <input type="checkbox" checked={p.profile.adult === true} onChange={(e) => progression.setProfile({ adult: e.target.checked, roast: !e.target.checked && p.profile.roast === "savage" ? "cheeky" : p.profile.roast })} /> I&apos;m 18 or older
                </label>
              </section>

              <section className="panel" aria-labelledby="achv-h">
                <h2 id="achv-h">Badges</h2>
                <ul className="achv">
                  {ACHIEVEMENTS.map((a) => {
                    const earned = isEarned(a, p, mastery);
                    return (
                      <li key={a.id} className={earned ? "is-earned" : "is-locked"}>
                        <ArtSlot id={a.art} className="achv__art" decorative />
                        <div>
                          <b>{a.title}</b>
                          <span>{a.description}</span>
                        </div>
                        <span className="achv__state">{earned ? "Earned" : "Locked"}</span>
                      </li>
                    );
                  })}
                </ul>
              </section>

              <section className="panel" aria-labelledby="prefs-h">
                <h2 id="prefs-h">About you</h2>
                <label className="field">
                  <span>Name</span>
                  <input
                    defaultValue={p.profile.name ?? ""}
                    maxLength={24}
                    placeholder="Your name (optional)"
                    autoComplete="nickname"
                    onBlur={(e) => progression.setProfile({ name: e.target.value.trim() || null })}
                  />
                </label>
                <Pref title="You are">
                  <OptionList items={GENDERS} value={p.profile.gender} onPick={(gender) => progression.setProfile({ gender })} />
                </Pref>
                <Pref title="Your rival">
                  <OptionList
                    items={RIVAL_PICK}
                    value={p.profile.rival ?? "auto"}
                    onPick={(v) => progression.setProfile({ rival: v === "auto" ? null : v })}
                  />
                  {p.profile.rival === null && <p className="onboard__note">Right now: {rivalFor(p.profile.gender) === "dario" ? "Dario" : "Nathalie"}.</p>}
                </Pref>
              </section>

              <SavePanel p={p} />
              <p className="onboard__note">{ONBOARDING_COPY.done}</p>

            </div>
          </>
        );
      }}
    </PlayShell>
  );
}

function Pref({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="pref">
      <summary>{title}</summary>
      {children}
    </details>
  );
}
