"use client";
// Home: where you stand at a glance, built only from the UI kit and the real save.
// Layout follows the owner's learning-dashboard reference, drawn in our sticker style.
import { readTopia, unopened } from "@/lib/topia";
import Link from "next/link";
import { missionCode } from "@/lib/campaign/code";
import type { CampaignIndex } from "@/lib/campaign/types";
import { type ProgressionState } from "@/lib/progression";
import { homeData, type WorldCard } from "@/lib/home";
import { mentorFor } from "@/content/mentors";
import { asset } from "@/content/assets";
import { ActivityCard, Bar, Card, Chip, FaceStack, GoButton, HeroCard, HighlightLast, Icon } from "@/components/ui/kit";
import { missionHref } from "./CampaignMap";
import { PlayShell } from "./PlayShell";
import { MarketStrip } from "./MarketStrip";
import { ArenaCard } from "./ArenaCard";
import { ARENA_MENTORS, ARENA_READY } from "@/lib/arena";
import { demoOn } from "@/lib/campaign/unlocks";
import { VolumeControl } from "@/components/ui";
import { STORY_READY } from "@/lib/arena";
import { GoldMask } from "./GoldMask";
import { ScannerCard } from "./ScannerScreen";


export function HomeScreen({ campaign }: { campaign: CampaignIndex }) {
  return (
    <PlayShell tone="twilight" tab="home" calm>
      {(p) => <Home p={p} campaign={campaign} />}
    </PlayShell>
  );
}

function Home({ p, campaign }: { p: ProgressionState; campaign: CampaignIndex }) {
  const h = homeData(campaign, p);
  const met = h.worlds.filter((w) => w.state === "open" || w.state === "complete");

  // Two Homes (owner 2026-12-13: "encourage newcomers to start well and not feel overwhelmed, and those who
  // come back to pick up where they left"). Newcomers (under 3 missions): one big Start, two first steps,
  // a one-line market peek. Returning players: Continue first, then the Arena, worlds, shop and story.
  // Cut 2026-12-14 (owner): Daily Quest, the Rival card (Rival is in the Arena), stat tiles, island bar, week chart,
  // streak chip, "What you'll learn", "Meet the cast", Arnold's Billboard. Progress lives in the top bar, Map and results.
  const newbie = h.cleared < NEWCOMER_MISSIONS;
  const name = p.profile.name;
  const where = h.next ? `Mission ${missionCode(h.next.world.num, h.next.mission)}, World ${h.next.world.num}` : "Every open world cleared";

  const hello = (
    <header className="home__hello">
      <span className="home__sollie">
        <img src={asset("sollie.face").file} alt="Sollie" />
      </span>
      <div className="home__hi">
        <h1>{h.fresh ? (name ? `Welcome, ${name}!` : "Welcome, partner!") : newbie ? (name ? `Nice start, ${name}!` : "Nice start!") : name ? `Welcome back, ${name}!` : "Welcome back!"}</h1>
        <p className="home__sub">
          {h.fresh ? "Start here: one short mission with Sollie." : newbie ? `Keep going: ${where}` : h.next ? `Pick up where you left off: ${where}` : where}
        </p>
      </div>
      <span className="home__tools">
        <VolumeControl className="home__vol" />
      </span>
    </header>
  );

  if (newbie)
    return (
      <div className="home home--new">
        {/* CoinGecko stays at the top (owner 2026-12-12), as one line until tapped. */}
        <MarketStrip compact />
        {hello}
        {demoOn() && <JudgeTour />}
        <div className="home__hero">
          <Continue h={h} />
        </div>
        {STORY_READY && <StoryCard />}
        <FirstSteps p={p} campaign={campaign} />
        <WorldsSection h={h} met={met} />
        {ARENA_READY && <ArenaCard campaign={campaign} p={p} where="home" />}
        <BigScreen />
        <TopiaCard p={p} />
      </div>
    );

  return (
    <div className="home home--back">
      {/* Live CoinGecko market first, above everything (owner 2026-12-12). A data credit, not a sponsorship.
          One line on phones so Continue stays on the first screen; Arnold's full board is further down. */}
      <MarketStrip compact="phone" />
      {hello}
      {demoOn() && <JudgeTour />}

      <div className="home__hero">
        <Continue h={h} />
      </div>

      {ARENA_READY && <ArenaCard campaign={campaign} p={p} where="home" />}
      <BigScreen />

      <WorldsSection h={h} met={met} />

      <TopiaCard p={p} />
      {STORY_READY && <StoryCard />}
    </div>
  );
}

/** Under this many cleared missions, Home is the calm newcomer version. */
const NEWCOMER_MISSIONS = 3;

function WorldsSection({ h, met }: { h: ReturnType<typeof homeData>; met: WorldCard[] }) {
  return (
    <section className="sx-section home__worlds" aria-label="My worlds">
      <div className="sx-section__head">
        <span className="home__worlds-title">
          <h2>My worlds</h2>
          {met.length > 0 && (
            <FaceStack
              label={`Mentors you've met: ${met.map((w) => mentorFor(w.world.id)?.name).filter(Boolean).join(", ")}`}
              faces={met.flatMap((w) => {
                const m = mentorFor(w.world.id);
                const src = m && asset(m.face).file;
                return src ? [{ src, alt: m.name, world: w.world.id }] : [];
              })}
            />
          )}
        </span>
      </div>
      <div className="home__acts">
        {h.worlds.map((w) => (
          <WorldTile key={w.world.id} w={w} />
        ))}
      </div>
    </section>
  );
}

/** A newcomer's three first steps, ticked from the real save. */
function FirstSteps({ p, campaign }: { p: ProgressionState; campaign: CampaignIndex }) {
  const cleared = Object.keys(p.missions).length;
  const first = campaign.worlds[0];
  const mentor = first && mentorFor(first.id);
  const gear = ARENA_MENTORS.find((m) => m.world === first?.id)?.gear.id;
  const steps = [
    { done: cleared >= 1, title: "Finish your first mission", sub: "Ellie shows you what money is.", href: null },
    { done: !!gear && readTopia(p.topia).owned.includes(gear), title: `Train in World 1, then face ${mentor?.name ?? "your mentor"} in the Arena`, sub: `A few more missions in World 1 first. Win to earn ${mentor?.name ?? "their"}'s gear.`, href: cleared >= NEWCOMER_MISSIONS && ARENA_READY ? "/play/arena" : null },
  ];
  const now = steps.findIndex((s) => !s.done);
  return (
    <Card className="home__steps" label="Your first steps">
      <p className="sx-eyebrow">Your first steps</p>
      <ol className="home__steps-list">
        {steps.map((s, i) => {
          const body = (
            <>
              <span className="home__step-mark" aria-hidden>{s.done ? "✓" : i + 1}</span>
              <span className="home__step-text">
                <b>{s.title}</b>
                <span>{s.sub}</span>
              </span>
            </>
          );
          const state = s.done ? "is-done" : i === now ? "is-now" : "is-later";
          return (
            <li key={s.title} className={`home__step ${state}`} aria-current={i === now ? "step" : undefined}>
              {s.href && !s.done ? <Link href={s.href}>{body}</Link> : <div>{body}</div>}
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

/** Judge tour (/play?demo=1): the things worth seeing in three minutes. */
const TOUR = [
  { href: "/play/desk", title: "Arnold's Desk", sub: "One real coin from CoinGecko, its chart and a question built from today's numbers." },
  { href: "/play/arena", title: "Arena", sub: "Quiz battles against the mentors, and the Daily Rival on live CoinGecko numbers." },
  { href: "/play/reading-charts/rc-04-moving-averages", title: "World 4: moving averages", sub: "Read a real chart and the averages on it." },
];

function JudgeTour() {
  return (
    <Card className="home__tour" label="Judge tour">
      <div className="sx-card__head">
        <div>
          <p className="sx-eyebrow">Judge tour · every world unlocked</p>
          <h2 className="sx-title">Try these</h2>
        </div>
        <a className="cast-link" href="/play?demo=0">Turn off</a>
      </div>
      <ol className="home__tour-list">
        {TOUR.map((t) => (
          <li key={t.href}>
            <Link href={t.href}>
              <b>{t.title}</b>
              <span>{t.sub}</span>
            </Link>
          </li>
        ))}
      </ol>
    </Card>
  );
}

function Continue({ h }: { h: ReturnType<typeof homeData> }) {
  if (!h.next)
    return (
      <Card label="All cleared">
        <h2 className="sx-title">Every open world is cleared</h2>
        <p className="sx-sub">New worlds show up here as soon as they open. The Arena is waiting meanwhile.</p>
      </Card>
    );
  const { mission, world } = h.next;
  const mentor = mentorFor(world.id);
  const art = mentor ? asset(mentor.art).file : undefined;
  const mastery = mission.kind === "mastery";
  return (
    <HeroCard
      world={world.id}
      href={missionHref(world.id, mission.id)}
      eyebrow={`World ${world.num}${mentor ? ` · ${mentor.name}` : ""}`}
      title={<HighlightLast text={mission.title} />}
      sub={mission.goal}
      cta={h.fresh ? "Start" : "Continue"}
      art={art}
      artAlt={mentor ? `${mentor.name}, ${world.title} mentor` : ""}
    >
      <Chip tone="dark">{mastery ? `${missionCode(world.num, mission)} · CoinGecko Challenge` : `Mission ${missionCode(world.num, mission)}`}</Chip>
    </HeroCard>
  );
}


function WorldTile({ w }: { w: WorldCard }) {
  const mentor = mentorFor(w.world.id);
  const face = mentor ? asset(mentor.face).file : undefined;
  const reachable = w.state === "open" || w.state === "complete";
  const status = w.state === "coming-soon" ? "Coming soon" : w.state === "locked" ? "Locked" : w.state === "complete" ? "Cleared" : null;
  return (
    <ActivityCard
      href={reachable ? `/play/${w.world.id}` : undefined}
      world={w.world.id}
      art={face}
      locked={!reachable}
      kicker={`World ${w.world.num}${mentor ? ` · ${mentor.name}` : ""}`}
      title={w.world.title}
      value={w.done}
      unit={`/ ${w.total} missions`}
      label={`World ${w.world.num}, ${w.world.title}: ${status ?? `${w.done} of ${w.total} missions`}`}
    >
      {w.masteryDone ? (
        <span className="sx-world__mastered">
          {Icon.crown}Mastered
        </span>
      ) : status ? (
        <span className="sx-act__status">{status}</span>
      ) : (
        <Bar value={w.total ? w.done / w.total : 0} label={`${w.world.title}: ${w.done} of ${w.total}`} />
      )}
    </ActivityCard>
  );
}

/** Arnold's Big Screen, desktop only (phones reach it from the Map; Home stays as it was there). */
function BigScreen() {
  return (
    <div className="home__screen">
      <ScannerCard />
    </div>
  );
}

/** The story in six chapters (owner 2026-12-14: "a story section to explain the game"). */
function StoryCard() {
  return (
    <Card href="/play/story" className="home__story" label="The story">
      <div className="home__rival-row">
        <span className="home__story-icon" aria-hidden>
          <GoldMask size={42} />
        </span>
        <div className="home__rival-text">
          <p className="sx-eyebrow">New here?</p>
          <h2 className="sx-title">The story</h2>
          <p className="sx-sub">Who raided Soltopia, and how you catch them. Six short chapters.</p>
        </div>
        <GoButton size="sm" tone="mint" />
      </div>
    </Card>
  );
}

/** $TOPIA balance and chests waiting to be opened. */
function TopiaCard({ p }: { p: ProgressionState }) {
  const t = readTopia(p.topia);
  const waiting = unopened(t).length;
  return (
    <Card href="/play/shop" className="home__topia" label="Topia shop">
      <div className="home__rival-row">
        <span className="home__topia-coin topia-coin" aria-hidden />
        <div className="home__rival-text">
          <p className="sx-eyebrow">Topia shop</p>
          <h2 className="sx-title">{t.balance.toLocaleString("en-US")} $TOPIA</h2>
          <p className="sx-sub">{waiting ? `${waiting} chest${waiting === 1 ? "" : "s"} waiting to open!` : "Earn chests in the Daily Rival and CoinGecko Challenges."}</p>
        </div>
        <GoButton size="sm" tone="mint" />
      </div>
    </Card>
  );
}
