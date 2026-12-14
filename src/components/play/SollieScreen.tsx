"use client";
// My Sollie: the companion profile. Sollie's greeting, roast intensity, the
// player's preferences, stats and achievements. Layout is a functional
// placeholder until the approved UI design lands.
import Link from "next/link";
import type { ReactNode } from "react";
import type { CampaignIndex } from "@/lib/campaign/types";
import { DAILY_GOAL_XP, effectiveRoast, liveStreak, rivalTally } from "@/lib/progression";
import { progression, today } from "@/lib/progressionStore";
import { isEarned, type WorldMastery } from "@/lib/achievements";
import { ACHIEVEMENTS } from "@/content/achievements";
import { DAILY_GOALS, GENDERS, GOAL_LINES, GOALS, LEVELS, ROAST } from "@/content/onboarding";
import { rivalFor } from "@/content/rivalFlirt";
import { sollieGreeting } from "@/content/sollie";
import { ArtSlot, SoundSettings } from "@/components/ui";
import { Hud, OptionList, PlayShell } from "./PlayShell";
import { WalletPanel } from "./WalletPanel";
import { GoldMask } from "./GoldMask";
import { SavePanel } from "./SavePanel";

const RIVAL_PICK = [
  { id: "auto", label: "Match my answer", sub: "Female: Dario. Male or other: Nathalie." },
  { id: "nathalie", label: "Nathalie" },
  { id: "dario", label: "Dario" },
] as const;

export function SollieScreen({ campaign }: { campaign: CampaignIndex }) {
  const mastery: WorldMastery = Object.fromEntries(campaign.worlds.map((w) => [w.id, w.mastery?.id ?? null]));
  const totalMissions = campaign.worlds.reduce((n, w) => n + w.missions.length + (w.mastery ? 1 : 0), 0);

  return (
    <PlayShell tone="twilight" tab="me">
      {(p) => {
        const streak = liveStreak(p, today());
        const cleared = Object.keys(p.missions).length;
        const tally = rivalTally(p);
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

              <Link className="ui-btn ui-btn--mint cast__open" href="/play/cast">Meet the cast and make your look</Link>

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

              <section className="panel" aria-labelledby="sound-h">
                <h2 id="sound-h">Sound</h2>
                <SoundSettings />
              </section>

              <section className="panel stats" aria-labelledby="stats-h">
                <h2 id="stats-h">Your journey</h2>
                <dl>
                  <Stat k="XP" v={p.xp} />
                  <Stat k="Day streak" v={streak} />
                  <Stat k="Missions cleared" v={`${cleared}/${totalMissions}`} />
                  <Stat k="Rival record" v={`${tally.wins}W ${tally.losses}L ${tally.draws}D`} />
                  <Stat k="Daily goal" v={`${DAILY_GOAL_XP[p.profile.dailyGoal]} XP`} />
                </dl>
              </section>

              <section className="panel" aria-labelledby="achv-h">
                <h2 id="achv-h">Achievements</h2>
                <ul className="achv">
                  {ACHIEVEMENTS.map((a) => {
                    const earned = isEarned(a, p, mastery);
                    return (
                      <li key={a.id} className={earned ? "is-earned" : "is-locked"}>
                        <ArtSlot id={a.art} className="achv__art" decorative />
                        <div>
                          <b>{a.title}</b>
                          <span>{a.description}</span>
                          {a.onchain && <span className="achv__chain">Can be recorded on Solana</span>}
                        </div>
                        <span className="achv__state">{earned ? "Earned" : "Locked"}</span>
                      </li>
                    );
                  })}
                </ul>
                <div id="devnet">
                  <WalletPanel p={p} mastery={mastery} />
                </div>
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
                <Pref title="Your goal">
                  <OptionList items={GOALS} value={p.profile.goal as (typeof GOALS)[number]["id"] | null} onPick={(goal) => progression.setProfile({ goal })} />
                </Pref>
                <Pref title="Experience">
                  <OptionList items={LEVELS} value={p.profile.level as (typeof LEVELS)[number]["id"] | null} onPick={(level) => progression.setProfile({ level })} />
                </Pref>
                <Pref title="Daily goal">
                  <OptionList items={DAILY_GOALS} value={p.profile.dailyGoal} onPick={(dailyGoal) => progression.setProfile({ dailyGoal })} />
                </Pref>
              </section>

              <SavePanel p={p} />

            </div>
          </>
        );
      }}
    </PlayShell>
  );
}

function Stat({ k, v }: { k: string; v: ReactNode }) {
  return (
    <div>
      <dt>{k}</dt>
      <dd>{v}</dd>
    </div>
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
