"use client";
// Shared frame for every /play screen: waits for saved progress to load,
// runs onboarding once, and draws the HUD. Works for any campaign size.
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { DAILY_GOAL_XP, liveStreak, xpToday, type DailyGoal, type ProgressionState, type RoastLevel } from "@/lib/progression";
import { AGES, DAILY_GOALS, GENDERS, GOALS, IMPOSSIBLE, LEVELS, ONBOARDING_COPY, ROAST } from "@/content/onboarding";
import { progression, rivalDay, today, useProgression } from "@/lib/progressionStore";
import type { CampaignIndex } from "@/lib/campaign/types";
import { asset } from "@/content/assets";
import { ArtSlot, StatPill, TactileButton, Logo } from "@/components/ui";
import { MyAvatar } from "@/components/Avatar";
import { installSounds } from "@/lib/sound";
import { Highlight, Icon, PillNav, RoundBack, SwipeButton, type NavTab } from "@/components/ui/kit";

export type Tab = "home" | "adventure" | "rival" | "sollie";

/** The one look (owner, 2026-12-10: "go full non-comic"). Comic is archived in docs/legacy/comic_theme. */
const THEME = "minimal";

/**
 * "twilight" for menus and competitive modes, "day" for adventure missions.
 * Pass `tab` to show the main game navigation (left out inside missions).
 * `worldId` gives the page a light tint of that world's colour (flat background, no scene).
 */
export function PlayShell({ tone, tab, worldId, calm, children }: { tone: "twilight" | "day"; tab?: Tab; worldId?: string; calm?: boolean; children: (p: ProgressionState) => ReactNode }) {
  const p = useProgression();
  const theme = THEME;
  const tint = worldId ? { "data-world": worldId } : {};
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    installSounds();
    setHydrated(true);
  }, []);
  if (!hydrated)
    return (
      <div className={`play play--${tone}`} data-theme={theme} aria-busy="true" />
    );
  if (!p.profile.onboarded) return <Onboarding />;
  if (!tab)
    return (
      <div className={`play play--${tone}${worldId ? " play--world" : ""}`} data-theme={theme} {...tint}>
        {children(p)}
      </div>
    );
  return (
    <div className={`play play--${tone} play--pill ${calm ? "play--calm" : ""}${worldId ? " play--world" : ""}`} data-theme={theme} {...tint}>
      <PillNav tabs={pillTabs(p)} active={tab} />
      <div className="play__main">{children(p)}</div>
    </div>
  );
}

/** The floating pill nav's tabs (UI kit). Home is the landing screen. */
export const pillTabs = (p: ProgressionState): NavTab[] => [
  { id: "home", href: "/play", label: "Home", icon: Icon.home },
  { id: "adventure", href: "/play/map", label: "Map", icon: Icon.map },
  { id: "rival", href: "/play/rival", label: "Rival", icon: Icon.rival, dot: p.rival[rivalDay()] ? undefined : "Today's challenge is waiting" },
  { id: "sollie", href: "/play/sollie", label: "Sollie", icon: Icon.sollie },
];

/** Today's XP against the daily goal picked at onboarding. */
export function DailyMeter({ p }: { p: ProgressionState }) {
  const goal = DAILY_GOAL_XP[p.profile.dailyGoal];
  const got = xpToday(p, today());
  const pct = Math.min(1, got / goal);
  return (
    <HudItem
      className={`hud__daily ${got >= goal ? "is-met" : ""}`}
      title={`Daily goal: ${got} of ${goal} XP today`}
      icon={
        <svg viewBox="0 0 36 36" className="ui-daily__ring" aria-hidden>
          <circle cx="18" cy="18" r="15" />
          <circle cx="18" cy="18" r="15" strokeDasharray={`${pct * 94.2} 94.2`} className="is-fill" />
        </svg>
      }
      value={
        <>
          {got}
          <small>/{goal}</small>
        </>
      }
      label="XP today"
    />
  );
}

/** One stat in the top bar: icon, a big number and a small label under it. */
function HudItem({ icon, value, label, title, className = "" }: { icon: ReactNode; value: ReactNode; label: string; title: string; className?: string }) {
  return (
    <span className={`hud__item ${className}`} title={title} aria-label={title} role="img">
      <span className="hud__icon">{icon}</span>
      <span className="hud__text">
        <b>{value}</b>
        <small>{label}</small>
      </span>
    </span>
  );
}

/**
 * The top bar on menu screens (map, world, rival, My Sollie): one white rounded bar with
 * today's XP against the daily goal, total XP, streak and Atlas fragments, and your avatar.
 * Every number is from the save. Back button sits outside the bar when there is one.
 */
export function Hud({ p, campaign, back }: { p: ProgressionState; campaign: CampaignIndex; back?: { href: string; label: string } }) {
  const total = campaign.worlds.reduce((n, w) => n + w.missions.length + (w.mastery ? 1 : 0), 0);
  const streak = liveStreak(p, today());
  const found = p.ledger.fragments.length;
  return (
    <header className={`hud hud--bar${back ? " has-back" : ""}`}>
      {back && (
        <Link href={back.href} className="hud__back" aria-label={`Back to ${back.label}`}>
          <span className="hud__backicon" aria-hidden>
            {Icon.arrow}
          </span>
          <span className="hud__backlabel">{back.label}</span>
        </Link>
      )}
      <div className="hud__bar">
        <DailyMeter p={p} />
        <HudItem icon={Icon.bolt} value={p.xp} label="XP" title={`${p.xp} XP in total`} />
        <HudItem icon={Icon.flame} value={streak} label={streak === 1 ? "day" : "days"} title={`${streak} day streak`} />
        <HudItem icon={Icon.target} value={<>{found}<small>/{total}</small></>} label="Atlas" title={`Atlas fragments: ${found} of ${total} found`} />
        <Link href="/play/sollie" className="hud__me" aria-label="My Sollie">
          <MyAvatar size={38} />
        </Link>
      </div>
    </header>
  );
}

function Onboarding() {
  const theme = THEME;
  const [trap, setTrap] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [gender, setGender] = useState<(typeof GENDERS)[number]["id"] | null>(null);
  const [goal, setGoal] = useState<string | null>(null);
  const [level, setLevel] = useState<string | null>(null);
  const [dailyGoal, setDailyGoal] = useState<DailyGoal | null>(null);
  const [age, setAge] = useState<"adult" | "minor" | null>(null);
  const [roast, setRoast] = useState<RoastLevel>("cheeky");
  const [step, setStep] = useState(0);
  const [welcome, setWelcome] = useState(true);
  const STEPS = 8;
  const adult = age === "adult";
  const finish = () => {
    // Ask the browser to keep our save through storage clean-ups (granted silently or ignored).
    void navigator.storage?.persist?.().catch(() => {});
    return progression.setProfile({ name: name.trim() || null, gender, goal, level, adult, roast: !adult && roast === "savage" ? "cheeky" : roast, dailyGoal: dailyGoal ?? "regular", onboarded: true, createdAt: new Date().toISOString() });
  };

  const nav = (canGo: boolean, last = false, label?: string) => (
    <div className="onboard__nav">
      {step > 1 && <RoundBack onClick={() => setStep(step - 1)} />}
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

  if (welcome)
    return (
      <div className="play play--twilight" data-theme={theme}>
        <section className="welcome" aria-label="Welcome">
          <div className="welcome__card">
            <h1>
              Welcome to <Highlight>Soltopia</Highlight>
            </h1>
            <p>Learn crypto on an island where everyone pays in it. Sollie will guide you, and roast you.</p>
          </div>
          <img className="welcome__sollie" src={asset("sollie.idle").file} alt="Sollie the dodo, waving" />
          <div className="welcome__go">
            <SwipeButton icon={<img src={asset("sollie.idle").file} alt="" />} onClick={() => setWelcome(false)}>
              Get started
            </SwipeButton>
            <p className="onboard__note">{ONBOARDING_COPY.done}</p>
          </div>
        </section>
      </div>
    );
  return (
    <div className="play play--twilight" data-theme={theme}>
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
            <h1>{ONBOARDING_COPY.askGender}</h1>
            <OptionList items={GENDERS} value={gender} onPick={setGender} />
            <p className="onboard__note">{ONBOARDING_COPY.genderWhy}</p>
            {nav(Boolean(gender))}
          </>
        )}
        {step === 4 && (
          <>
            <h1>{ONBOARDING_COPY.askGoal(name.trim() || null)}</h1>
            <OptionList items={GOALS} value={goal} onPick={setGoal} />
            {nav(Boolean(goal))}
          </>
        )}
        {step === 5 && (
          <>
            <h1>{ONBOARDING_COPY.askLevel}</h1>
            <OptionList items={LEVELS} value={level} onPick={setLevel} />
            {nav(Boolean(level))}
          </>
        )}
        {step === 6 && (
          <>
            <h1>{ONBOARDING_COPY.askDaily}</h1>
            <OptionList items={DAILY_GOALS} value={dailyGoal} onPick={setDailyGoal} />
            {nav(Boolean(dailyGoal))}
          </>
        )}
        {step === 7 && (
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
