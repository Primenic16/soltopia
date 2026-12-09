"use client";
// Shared frame for every /play screen: waits for saved progress to load,
// runs onboarding once, and draws the HUD. Works for any campaign size.
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { liveStreak, type ProgressionState, type RoastLevel } from "@/lib/progression";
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
        <StatPill icon="icon.xp" value={p.xp} label="XP" />
        <StatPill icon="icon.streak" value={liveStreak(p, today())} label="Day streak" />
        <StatPill icon="atlas.fragment" value={`${p.ledger.fragments.length}/${total}`} label="Atlas fragments found" />
      </div>
    </header>
  );
}

export const ROAST: { id: RoastLevel; label: string; sample: string }[] = [
  { id: "gentle", label: "Gentle", sample: "Close. Have a look at why." },
  { id: "cheeky", label: "Cheeky", sample: "Bold choice. Wrong, but bold." },
  { id: "savage", label: "Savage", sample: "I've seen coconuts read charts better." },
];

export function RoastSettings({ roast }: { roast: RoastLevel }) {
  return (
    <section className="settings" aria-label="Sollie settings">
      <h2>Sollie&apos;s roast level</h2>
      <div className="segmented" role="radiogroup" aria-label="Roast level">
        {ROAST.map((r) => (
          <button key={r.id} type="button" role="radio" aria-checked={roast === r.id} className={roast === r.id ? "is-on" : ""} onClick={() => progression.setRoast(r.id)}>
            {r.label}
          </button>
        ))}
      </div>
      <p className="settings__sample">“{ROAST.find((r) => r.id === roast)?.sample}”</p>
    </section>
  );
}

const GOALS = ["Understand how crypto prices move", "Read charts with confidence", "Avoid beginner mistakes"];
const LEVELS = [
  { id: "new", label: "Brand new" },
  { id: "some", label: "I've bought a coin before" },
  { id: "charts", label: "I've looked at charts" },
];

function Onboarding() {
  const [name, setName] = useState("");
  const [goal, setGoal] = useState<string | null>(null);
  const [level, setLevel] = useState<string | null>(null);
  const [roast, setRoast] = useState<RoastLevel>("cheeky");
  const [step, setStep] = useState(0);
  const finish = () => progression.setProfile({ name: name.trim() || null, goal, level, roast, onboarded: true });

  const pick = <T extends string>(items: { id: T; label: string; sub?: string }[], value: T | null, set: (v: T) => void) => (
    <div className="choices">
      {items.map((it) => (
        <button key={it.id} type="button" className={`choice ${value === it.id ? "is-selected" : ""}`} onClick={() => set(it.id)} aria-pressed={value === it.id}>
          <b>{it.label}</b>
          {it.sub && <span className="choice__sub">“{it.sub}”</span>}
        </button>
      ))}
    </div>
  );

  return (
    <div className="play play--twilight">
      <section className="onboard">
        <ArtSlot id="sollie.idle" className="onboard__sollie" alt="Sollie the dodo" />
        {step === 0 && (
          <>
            <h1>I&apos;m Sollie. I lost my Atlas. You&apos;re helping me find it.</h1>
            <label className="field">
              <span>What should I call you?</span>
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={24} placeholder="Your name (optional)" autoComplete="nickname" />
            </label>
            <TactileButton big onClick={() => setStep(1)}>Next</TactileButton>
          </>
        )}
        {step === 1 && (
          <>
            <h1>What do you want out of this{name.trim() ? `, ${name.trim()}` : ""}?</h1>
            {pick(GOALS.map((g) => ({ id: g, label: g })), goal, setGoal)}
            <TactileButton big onClick={() => setStep(2)} disabled={!goal}>Next</TactileButton>
          </>
        )}
        {step === 2 && (
          <>
            <h1>How much do you know already?</h1>
            {pick(LEVELS, level, setLevel)}
            <TactileButton big onClick={() => setStep(3)} disabled={!level}>Next</TactileButton>
          </>
        )}
        {step === 3 && (
          <>
            <h1>How hard should I roast you when you&apos;re wrong?</h1>
            {pick(ROAST.map((r) => ({ id: r.id, label: r.label, sub: r.sample })), roast, setRoast)}
            <TactileButton big tone="mint" onClick={finish}>Let&apos;s go</TactileButton>
          </>
        )}
        <p className="onboard__note">Practice only: no real money, no trading advice.</p>
      </section>
    </div>
  );
}
