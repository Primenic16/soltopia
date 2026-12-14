"use client";
// Shared frame for every /play screen: waits for saved progress to load,
// runs onboarding once, and draws the HUD. Works for any campaign size.
import { readTopia, unopened } from "@/lib/topia";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { DAILY_GOAL_XP, liveStreak, xpToday, type DailyGoal, type ProgressionState, type RoastLevel } from "@/lib/progression";
import { AGES, DAILY_GOALS, GOALS, IMPOSSIBLE, LEVELS, ONBOARDING_COPY, ROAST } from "@/content/onboarding";
import { progression, rivalDay, today, useProgression } from "@/lib/progressionStore";
import { ARENA_READY, STORY_READY } from "@/lib/arena";
import { StoryIntro } from "./StoryIntro";
import { STORY_FIRST_KEY, StoryChapters } from "./StoryChapters";
import type { CampaignIndex } from "@/lib/campaign/types";
import { asset } from "@/content/assets";
import { ArtSlot, StatPill, TactileButton, Logo, VolumeControl } from "@/components/ui";
import { MyAvatar } from "@/components/Avatar";
import { installSounds } from "@/lib/sound";
import { setTrack } from "@/lib/music";
import { Welcome } from "./Welcome";
import { MomentHost } from "./MomentCard";
import { PlayLoading } from "./PlayLoading";
import { Creator } from "./Creator";
import { CAST_READY } from "@/content/players";
import { CharacterPicker } from "./CharacterPicker";
import { rememberReferrer, syncReferrals } from "@/lib/share";
import { DEFAULT_LOOK, type PlayerLook } from "@/content/playerLook";
import { DEMO_KEY, TESTER_KEY } from "@/lib/campaign/unlocks";
import { Highlight, Icon, PillNav, RoundBack, SwipeButton, type NavTab } from "@/components/ui/kit";

export type Tab = "home" | "adventure" | "rival" | "arena" | "shop" | "me" | "sollie";

/** The one look (owner, 2026-12-10: "go full non-comic"). Comic is archived in docs/legacy/comic_theme. */
const THEME = "minimal";

/**
 * "twilight" for menus and competitive modes, "day" for adventure missions.
 * Pass `tab` to show the main game navigation (left out inside missions).
 * `worldId` gives the page a light tint of that world's colour (flat background, no scene).
 */
export function PlayShell({ tone, tab, worldId, calm, children }: { tone: "twilight" | "day"; tab?: Tab; worldId?: string; calm?: boolean; children: (p: ProgressionState) => ReactNode }) {
  // Tester mode switch from the address bar (dev only; see TESTER_KEY in lib/campaign/unlocks).
  useEffect(() => {
    // Arrived through a friend's share link (?ref=code): remember who sent you (lib/share.ts).
    rememberReferrer(window.location.search);
    // Judge tour switch, any build: ?demo=1 on, ?demo=0 off (see DEMO_KEY).
    const d = new URLSearchParams(window.location.search).get("demo");
    if (d === "1" || d === "0") {
      if (d === "1") localStorage.setItem(DEMO_KEY, "1");
      else localStorage.removeItem(DEMO_KEY);
      window.location.replace(window.location.pathname);
      return;
    }
    if (process.env.NODE_ENV === "production") return;
    const q = new URLSearchParams(window.location.search).get("unlock");
    if (q !== "all" && q !== "off") return;
    if (q === "all") localStorage.setItem(TESTER_KEY, "1");
    else localStorage.removeItem(TESTER_KEY);
    window.location.replace(window.location.pathname); // reload so every screen sees the switch
  }, []);
  const p = useProgression();
  // Referrals (lib/share.ts): report a first cleared mission if a friend sent you; collect friends you sent.
  const cleared = Object.keys(p.missions).length;
  useEffect(() => {
    // No cancel: the server already marked these friends as collected, so the reward must always land.
    void syncReferrals(cleared).then((n) => n > 0 && progression.referralPaid(n));
  }, [cleared]);
  const theme = THEME;
  const tint = worldId ? { "data-world": worldId } : {};
  const [hydrated, setHydrated] = useState(false);
  // The story's six chapters show once, right after onboarding (owner 2026-12-14), and can be skipped.
  const [, storyClosed] = useState(0);
  useEffect(() => {
    installSounds();
    // Calm island music everywhere; an Arena fight switches to its own track while it runs (ArenaScreen).
    setTrack("island");
    setHydrated(true);
  }, []);
  if (!hydrated) return <PlayLoading />;
  if (!p.profile.onboarded) return <Onboarding />;
  if (STORY_READY && localStorage.getItem(STORY_FIRST_KEY) === "1")
    return (
      <div className="play play--twilight" data-theme={theme}>
        <div className="story-first">
          <StoryChapters
            onDone={() => {
              localStorage.removeItem(STORY_FIRST_KEY);
              storyClosed((n) => n + 1);
            }}
          />
        </div>
      </div>
    );
  if (!tab)
    return (
      <div className={`play play--${tone}${worldId ? " play--world" : ""}`} data-theme={theme} {...tint}>
        {children(p)}
        <MomentHost />
      </div>
    );
  return (
    <div className={`play play--${tone} play--pill ${calm ? "play--calm" : ""}${worldId ? " play--world" : ""}`} data-theme={theme} {...tint}>
      <PillNav tabs={pillTabs(p)} active={tab} />
      <div className="play__main">{children(p)}</div>
      <MomentHost />
    </div>
  );
}

/** The floating pill nav's tabs (UI kit). Home is the landing screen. */
export const pillTabs = (p: ProgressionState): NavTab[] => [
  { id: "home", href: "/play", label: "Home", icon: Icon.home },
  { id: "adventure", href: "/play/map", label: "Map", icon: Icon.map },
  // Owner 2026-12-13 ("Map tile + nav"): the Arena tab takes the Rival tab's place; the Daily Rival is one of its modes.
  ARENA_READY
    ? { id: "arena", href: "/play/arena", label: "Arena", icon: Icon.rival, feature: true, dot: p.rival[rivalDay()] ? undefined : "Today's Rival challenge is waiting" }
    : { id: "rival", href: "/play/rival", label: "Rival", icon: Icon.rival, dot: p.rival[rivalDay()] ? undefined : "Today's challenge is waiting" },
  { id: "shop", href: "/play/shop", label: "Shop", icon: Icon.shop, dot: unopened(readTopia(p.topia)).length ? "A chest is waiting to be opened" : undefined },
  // Me: your own character's face is the icon (owner, 2026-12-11: "a dedicated icon").
  { id: "me", href: "/play/me", label: "Me", icon: Icon.sollie, face: <MyAvatar size={30} className="sx-nav__face" /> },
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
          {got >= goal && <path d="M11 18.5l4.5 4.5 9.5-10" className="is-check" />}
        </svg>
      }
      value={got >= goal ? "Goal ✓" : <>{got}<small>/{goal}</small></>}
      label="Daily goal"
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
      </span>
    </span>
  );
}

/**
 * The top bar on menu screens (map, world, rival, My Sollie): one white rounded bar with
 * today's XP against the daily goal, total XP, streak, $TOPIA and your avatar.
 * Every number is from the save. Back button sits outside the bar when there is one.
 */
export function Hud({ p, campaign, back }: { p: ProgressionState; campaign: CampaignIndex; back?: { href: string; label: string } }) {
  void campaign; // kept in the props for callers
  const streak = liveStreak(p, today());
  const topia = readTopia(p.topia).balance;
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
      <VolumeControl className="hud__vol" />
      <div className="hud__bar">
        <DailyMeter p={p} />
        <HudItem className="hud__streak" icon={Icon.flame} value={streak} label="Streak" title={`${streak} day streak`} />
        <HudItem className="hud__xp" icon={Icon.bolt} value={p.xp.toLocaleString("en-US")} label="XP" title={`${p.xp} XP in total`} />
        <Link href="/play/shop" className="hud__item hud__topia" aria-label={`${topia} $TOPIA: open the Topia shop`} title={`${topia} $TOPIA`}>
          <span className="hud__icon"><span className="topia-coin" aria-hidden /></span>
          <span className="hud__text"><b>{topia.toLocaleString("en-US")}</b></span>
        </Link>
        <Link href="/play/me" className="hud__me" aria-label="Me: your character">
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
  const [goal, setGoal] = useState<string | null>(null);
  const [level, setLevel] = useState<string | null>(null);
  const [dailyGoal, setDailyGoal] = useState<DailyGoal | null>(null);
  const [age, setAge] = useState<"adult" | "minor" | null>(null);
  const [roast, setRoast] = useState<RoastLevel>("cheeky");
  const [step, setStep] = useState(0);
  const [welcome, setWelcome] = useState(true);
  // The story's opening plays once, right before you pick who you play (docs/STORY.md).
  const [introDone, setIntroDone] = useState(!STORY_READY);
  const STEPS = 8;
  const [look, setLook] = useState<PlayerLook | null>(null);
  const myLook: PlayerLook = look ?? DEFAULT_LOOK.female;
  // No separate gender step (critique 2026-12-12, #5): the creator's Female/Male sets the rival.
  // "Other" stays available in Me → settings.
  const gender = myLook.base;
  const adult = age === "adult";
  const finish = () => {
    // Ask the browser to keep our save through storage clean-ups (granted silently or ignored).
    void navigator.storage?.persist?.().catch(() => {});
    if (STORY_READY) localStorage.setItem(STORY_FIRST_KEY, "1");
    return progression.setProfile({ name: name.trim() || null, gender, goal, level, adult, roast: !adult && roast === "savage" ? "cheeky" : roast, dailyGoal: dailyGoal ?? "regular", look: myLook, onboarded: true, createdAt: new Date().toISOString() });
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
      <div className="play play--twilight play--welcome" data-theme={theme}>
        <Welcome onStart={() => setWelcome(false)} />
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
            {nav(Boolean(age))}
          </>
        )}
        {step === 3 && (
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
        {step === 4 && !introDone && <StoryIntro onDone={() => setIntroDone(true)} />}
        {step === 4 && introDone && (
          <>
            <h1>{ONBOARDING_COPY.askLook}</h1>
            <div className="cast__you onboard__creator">
              {CAST_READY ? <CharacterPicker look={myLook} onChange={setLook} startersOnly title="Pick who you play" /> : <Creator look={myLook} onChange={setLook} hint="" soon={false} />}
            </div>
            <p className="onboard__note">{ONBOARDING_COPY.lookWhy}</p>
            {nav(true)}
          </>
        )}
        {step === 5 && (
          <>
            <h1>{ONBOARDING_COPY.askGoal(name.trim() || null)}</h1>
            <OptionList items={GOALS} value={goal} onPick={setGoal} />
            {nav(Boolean(goal))}
          </>
        )}
        {step === 6 && (
          <>
            <h1>{ONBOARDING_COPY.askLevel}</h1>
            <OptionList items={LEVELS} value={level} onPick={setLevel} />
            {nav(Boolean(level))}
          </>
        )}
        {step === 7 && (
          <>
            <h1>{ONBOARDING_COPY.askDaily}</h1>
            <OptionList items={DAILY_GOALS} value={dailyGoal} onPick={setDailyGoal} />
            {nav(Boolean(dailyGoal), true)}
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
