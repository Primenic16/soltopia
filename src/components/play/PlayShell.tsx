"use client";
// Shared frame for every /play screen: waits for saved progress to load,
// runs onboarding once, and draws the HUD. Works for any campaign size.
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { DAILY_GOAL_XP, liveStreak, xpToday, type DailyGoal, type ProgressionState, type RoastLevel } from "@/lib/progression";
import { AGES, DAILY_GOALS, GOALS, IMPOSSIBLE, LEVELS, ONBOARDING_COPY, ROAST } from "@/content/onboarding";
import { progression, rivalDay, today, useProgression } from "@/lib/progressionStore";
import type { CampaignIndex } from "@/lib/campaign/types";
import { ArtSlot, StatPill, TactileButton, Logo } from "@/components/ui";
import { installSounds } from "@/lib/sound";
import { IslandBackdrop, type WorldBackdrop } from "./IslandBackdrop";
import { Icon, PillNav, useUiTheme, type NavTab } from "@/components/ui/kit";

export type Tab = "home" | "adventure" | "rival" | "sollie";

/**
 * "twilight" for menus and competitive modes, "day" for adventure missions.
 * Pass `tab` to show the main game navigation (left out inside missions).
 */
export function PlayShell({ tone, tab, world, nav, calm, children }: { tone: "twilight" | "day"; tab?: Tab; world?: WorldBackdrop; nav?: "pill"; calm?: boolean; children: (p: ProgressionState) => ReactNode }) {
  const p = useProgression();
  const theme = useUiTheme();
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    installSounds();
    setHydrated(true);
  }, []);
  if (!hydrated)
    return (
      <div className={`play play--${tone}`} aria-busy="true">
        <IslandBackdrop tone={tone} />
      </div>
    );
  if (!p.profile.onboarded) return <Onboarding />;
  if (!tab)
    return (
      <div className={`play play--${tone}`}>
        <IslandBackdrop tone={tone} world={world} />
        {children(p)}
      </div>
    );
  if (nav === "pill")
    return (
      <div className={`play play--${tone} play--pill ${calm ? "play--calm" : ""}`} data-theme={theme}>
        <IslandBackdrop tone={tone} world={world} />
        <PillNav tabs={pillTabs(p)} active={tab} />
        <div className="play__main">{children(p)}</div>
      </div>
    );
  return (
    <div className={`play play--${tone} play--nav`}>
      <IslandBackdrop tone={tone} world={world} />
      <GameNav tab={tab} p={p} />
      <div className="play__main">{children(p)}</div>
    </div>
  );
}

const TABS: { id: Tab; href: string; label: string; icon: ReactNode }[] = [
  {
    id: "adventure",
    href: "/play",
    label: "Adventure",
    icon: <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14" />,
  },
  {
    id: "rival",
    href: "/play/rival",
    label: "Daily Rival",
    icon: <path d="M13 2L4 14h7l-1 8 9-12h-7z" />,
  },
  {
    id: "sollie",
    href: "/play/sollie",
    label: "My Sollie",
    icon: <path d="M12 21c-4.4 0-8-3-8-7.5C4 8 7.6 3 12 3s8 5 8 10.5C20 18 16.4 21 12 21zM9 10h.01M15 10h.01M10 15c1.2.8 2.8.8 4 0" />,
  },
];

/** The floating pill nav's tabs (UI kit). Home is the landing screen. */
export const pillTabs = (p: ProgressionState): NavTab[] => [
  { id: "home", href: "/play/home", label: "Home", icon: Icon.home },
  { id: "adventure", href: "/play", label: "Map", icon: Icon.map },
  { id: "rival", href: "/play/rival", label: "Rival", icon: Icon.rival, dot: p.rival[rivalDay()] ? undefined : "Today's challenge is waiting" },
  { id: "sollie", href: "/play/sollie", label: "Sollie", icon: Icon.sollie },
];

/** Main game navigation: bottom bar on phones, side rail on desktop. Icons are placeholders until the UI design lands. */
export function GameNav({ tab, p }: { tab: Tab; p: ProgressionState }) {
  const rivalPending = !p.rival[rivalDay()];
  return (
    <nav className="gamenav" aria-label="Main">
      <Logo className="gamenav__brand" size="sm" />
      {TABS.map((t) => (
        <Link key={t.id} href={t.href} className={`gamenav__tab ${t.id === tab ? "is-active" : ""}`} aria-current={t.id === tab ? "page" : undefined}>
          <svg viewBox="0 0 24 24" aria-hidden className="gamenav__icon">
            {t.icon}
          </svg>
          <span>{t.label}</span>
          {t.id === "rival" && rivalPending && <i className="gamenav__dot" aria-label="Today's challenge is waiting" />}
        </Link>
      ))}
    </nav>
  );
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
        <Logo className="hud__logo" size="sm" />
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
  const [trap, setTrap] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [goal, setGoal] = useState<string | null>(null);
  const [level, setLevel] = useState<string | null>(null);
  const [dailyGoal, setDailyGoal] = useState<DailyGoal | null>(null);
  const [age, setAge] = useState<"adult" | "minor" | null>(null);
  const [roast, setRoast] = useState<RoastLevel>("cheeky");
  const [step, setStep] = useState(0);
  const STEPS = 7;
  const adult = age === "adult";
  const finish = () => {
    // Ask the browser to keep our save through storage clean-ups (granted silently or ignored).
    void navigator.storage?.persist?.().catch(() => {});
    return progression.setProfile({ name: name.trim() || null, goal, level, adult, roast: !adult && roast === "savage" ? "cheeky" : roast, dailyGoal: dailyGoal ?? "regular", onboarded: true, createdAt: new Date().toISOString() });
  };

  const nav = (canGo: boolean, last = false, label?: string) => (
    <div className="onboard__nav">
      {step > 1 && (
        <TactileButton tone="ghost" onClick={() => setStep(step - 1)}>
          Back
        </TactileButton>
      )}
      <TactileButton big tone={last ? "mint" : "primary"} disabled={!canGo} onClick={() => (last ? finish() : setStep(step + 1))}>
        {label ?? (last ? "Let's go" : "Next")}
      </TactileButton>
    </div>
  );

  const roastIdx = ROAST.findIndex((r) => r.id === roast);
  const maxIdx = adult ? 2 : 1;
  const pickAge = (a: "adult" | "minor") => {
    setAge(a);
    if (a === "minor" && roast === "savage") setRoast("cheeky");
  };

  return (
    <div className="play play--twilight">
      <IslandBackdrop tone="twilight" />
      <section className="onboard" aria-label="Set up your player">
        <div className="onboard__dots" aria-label={`Step ${step + 1} of ${STEPS}`}>
          {Array.from({ length: STEPS }, (_, i) => (
            <span key={i} className={i <= step ? "is-on" : ""} />
          ))}
        </div>
        {step === 0 && (
          <>
            <Logo className="onboard__logo" size="lg" />
            <ArtSlot id="sollie.idle" className="onboard__sollie" alt="Sollie the dodo" />
            <p className="onboard__say">{IMPOSSIBLE.hello}</p>
            <h1 className="onboard__trap">{IMPOSSIBLE.question}</h1>
            <OptionList items={IMPOSSIBLE.answers} value={trap} onPick={(v) => { setTrap(v); setStep(1); }} />
          </>
        )}
        {step === 1 && (
          <>
            <ArtSlot id="sollie.wrong" className="onboard__sollie onboard__sollie--react" alt="Sollie, unimpressed" />
            <p className="onboard__roast">{IMPOSSIBLE.roasts[trap ?? "a"]}</p>
            <h1>{IMPOSSIBLE.verdict}</h1>
            <p className="onboard__say">{IMPOSSIBLE.trip}</p>
            {nav(true, false, "Take me to Soltopia")}
          </>
        )}
        {step === 2 && (
          <>
            <ArtSlot id="sollie.idle" className="onboard__sollie" alt="Sollie the dodo" />
            <h1>{ONBOARDING_COPY.intro}</h1>
            <label className="field">
              <span>{ONBOARDING_COPY.askName}</span>
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={24} placeholder="Your name (optional)" autoComplete="nickname" />
            </label>
            {nav(true)}
          </>
        )}
        {step === 3 && (
          <>
            <h1>{ONBOARDING_COPY.askGoal(name.trim() || null)}</h1>
            <OptionList items={GOALS} value={goal} onPick={setGoal} />
            {nav(Boolean(goal))}
          </>
        )}
        {step === 4 && (
          <>
            <h1>{ONBOARDING_COPY.askLevel}</h1>
            <OptionList items={LEVELS} value={level} onPick={setLevel} />
            {nav(Boolean(level))}
          </>
        )}
        {step === 5 && (
          <>
            <h1>{ONBOARDING_COPY.askDaily}</h1>
            <OptionList items={DAILY_GOALS} value={dailyGoal} onPick={setDailyGoal} />
            {nav(Boolean(dailyGoal))}
          </>
        )}
        {step === 6 && (
          <>
            <ArtSlot id="sollie.hint" className="onboard__sollie onboard__sollie--react" alt="Sollie, getting ready to roast" />
            <h1>{ONBOARDING_COPY.askAge}</h1>
            <OptionList items={AGES} value={age} onPick={pickAge} />
            {age && (
              <div className="roast-meter">
                <h2>{ONBOARDING_COPY.askRoast}</h2>
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={1}
                  value={roastIdx}
                  aria-label="Roast tolerance"
                  aria-valuetext={ROAST[roastIdx].label}
                  onChange={(e) => setRoast(ROAST[Math.min(Number(e.target.value), maxIdx)].id)}
                  className={`roast-meter__bar is-${roast}`}
                />
                <div className="roast-meter__labels">
                  {ROAST.map((r, i) => (
                    <button key={r.id} type="button" disabled={i > maxIdx} className={r.id === roast ? "is-on" : ""} onClick={() => setRoast(r.id)}>
                      {r.label}
                      {i === 2 && " 18+"}
                    </button>
                  ))}
                </div>
                <p className="roast-meter__sample">“{ROAST[roastIdx].sample}”</p>
                {!adult && <p className="onboard__note">{ONBOARDING_COPY.savageLocked}</p>}
              </div>
            )}
            {nav(Boolean(age), true)}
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
