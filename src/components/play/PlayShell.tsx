"use client";
// Shared frame for every /play screen: waits for saved progress to load,
// runs onboarding once, and draws the HUD. Works for any campaign size.
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { DAILY_GOAL_XP, liveStreak, xpToday, type DailyGoal, type ProgressionState, type RoastLevel } from "@/lib/progression";
import { DAILY_GOALS, GOALS, LEVELS, ONBOARDING_COPY, ROAST } from "@/content/onboarding";
import { progression, today, useProgression } from "@/lib/progressionStore";
import type { CampaignIndex } from "@/lib/campaign/types";
import { ArtSlot, StatPill, TactileButton } from "@/components/ui";

/** "twilight" for menus and competitive modes, "day" for adventure missions. */
export function PlayShell({ tone, children }: { tone: "twilight" | "day"; children: (p: ProgressionState) => ReactNode }) {
  const p = useProgression();
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  if (!hydrated) return <div className={`play play--${tone}`} aria-busy="true" />;
  if (!p.profile.onboarded) return <Onboarding />;
  return <div className={`play play--${tone}`}>{children(p)}</div>;
}

/** Today's XP against the daily goal picked at onboarding. */
export function DailyMeter({ p }: { p: ProgressionState }) {
  const goal = DAILY_GOAL_XP[p.profile.dailyGoal];
  const got = xpToday(p, today());
  const pct = Math.min(1, got / goal);
  return (
    <span className={`ui-pill ui-daily ${got >= goal ? "is-met" : ""}`} title={`Daily goal: ${got} of ${goal} XP today`} aria-label={`Daily goal: ${got} of ${goal} XP today`}>
      <svg viewBox="0 0 36 36" className="ui-daily__ring" aria-hidden>
        <circle cx="18" cy="18" r="15" />
        <circle cx="18" cy="18" r="15" strokeDasharray={`${pct * 94.2} 94.2`} className="is-fill" />
      </svg>
      <b>
        {got}/{goal}
      </b>
    </span>
  );
}

export function Hud({ p, campaign, back }: { p: ProgressionState; campaign: CampaignIndex; back?: { href: string; label: string } }) {
  const total = campaign.worlds.reduce((n, w) => n + w.missions.length + (w.mastery ? 1 : 0), 0);
  return (
    <header className="hud">
      {back ? (
        <Link href={back.href} className="ui-btn ui-btn--ghost hud__back">
          ← {back.label}
        </Link>
      ) : (
        <ArtSlot id="brand.logo" className="hud__logo" />
      )}
      <div className="hud__stats">
        <DailyMeter p={p} />
        <StatPill icon="icon.xp" value={p.xp} label="XP" />
        <StatPill icon="icon.streak" value={liveStreak(p, today())} label="Day streak" />
        <StatPill icon="atlas.fragment" value={`${p.ledger.fragments.length}/${total}`} label="Atlas fragments found" />
      </div>
    </header>
  );
}

function Onboarding() {
  const [name, setName] = useState("");
  const [goal, setGoal] = useState<string | null>(null);
  const [level, setLevel] = useState<string | null>(null);
  const [dailyGoal, setDailyGoal] = useState<DailyGoal | null>(null);
  const [roast, setRoast] = useState<RoastLevel>("cheeky");
  const [step, setStep] = useState(0);
  const STEPS = 5;
  const finish = () =>
    progression.setProfile({ name: name.trim() || null, goal, level, roast, dailyGoal: dailyGoal ?? "regular", onboarded: true, createdAt: new Date().toISOString() });

  const nav = (canGo: boolean, last = false) => (
    <div className="onboard__nav">
      {step > 0 && (
        <TactileButton tone="ghost" onClick={() => setStep(step - 1)}>
          Back
        </TactileButton>
      )}
      <TactileButton big tone={last ? "mint" : "primary"} disabled={!canGo} onClick={() => (last ? finish() : setStep(step + 1))}>
        {last ? "Let's go" : "Next"}
      </TactileButton>
    </div>
  );

  return (
    <div className="play play--twilight">
      <section className="onboard" aria-label="Set up your player">
        <div className="onboard__dots" aria-label={`Step ${step + 1} of ${STEPS}`}>
          {Array.from({ length: STEPS }, (_, i) => (
            <span key={i} className={i <= step ? "is-on" : ""} />
          ))}
        </div>
        <ArtSlot id="sollie.idle" className="onboard__sollie" alt="Sollie the dodo" />
        {step === 0 && (
          <>
            <h1>{ONBOARDING_COPY.intro}</h1>
            <label className="field">
              <span>{ONBOARDING_COPY.askName}</span>
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={24} placeholder="Your name (optional)" autoComplete="nickname" />
            </label>
            {nav(true)}
          </>
        )}
        {step === 1 && (
          <>
            <h1>{ONBOARDING_COPY.askGoal(name.trim() || null)}</h1>
            <OptionList items={GOALS} value={goal} onPick={setGoal} />
            {nav(Boolean(goal))}
          </>
        )}
        {step === 2 && (
          <>
            <h1>{ONBOARDING_COPY.askLevel}</h1>
            <OptionList items={LEVELS} value={level} onPick={setLevel} />
            {nav(Boolean(level))}
          </>
        )}
        {step === 3 && (
          <>
            <h1>{ONBOARDING_COPY.askDaily}</h1>
            <OptionList items={DAILY_GOALS} value={dailyGoal} onPick={setDailyGoal} />
            {nav(Boolean(dailyGoal))}
          </>
        )}
        {step === 4 && (
          <>
            <h1>{ONBOARDING_COPY.askRoast}</h1>
            <OptionList items={ROAST.map((r) => ({ id: r.id, label: r.label, sub: `“${r.sample}”` }))} value={roast} onPick={setRoast} />
            {nav(true, true)}
          </>
        )}
        <p className="onboard__note">{ONBOARDING_COPY.done}</p>
      </section>
    </div>
  );
}

/** Big tappable single-choice list (onboarding and profile). */
export function OptionList<T extends string>({ items, value, onPick }: { items: readonly { id: T; label: string; sub?: string }[]; value: T | null; onPick: (v: T) => void }) {
  return (
    <div className="choices" role="radiogroup">
      {items.map((it) => (
        <button key={it.id} type="button" role="radio" aria-checked={value === it.id} className={`choice ${value === it.id ? "is-selected" : ""}`} onClick={() => onPick(it.id)}>
          <b>{it.label}</b>
          {it.sub && <span className="choice__sub">{it.sub}</span>}
        </button>
      ))}
    </div>
  );
}
