"use client";
// Home: where you stand at a glance, built only from the UI kit and the real save.
// Layout follows the owner's learning-dashboard reference, drawn in our sticker style.
import { readTopia, unopened } from "@/lib/topia";
import Link from "next/link";
import { missionCode } from "@/lib/campaign/code";
import type { CampaignIndex } from "@/lib/campaign/types";
import { DAILY_GOAL_XP, liveStreak, missionWeek, rivalTally, xpToday, type ProgressionState } from "@/lib/progression";
import { progression, rivalDay, today } from "@/lib/progressionStore";
import { homeData, type WorldCard } from "@/lib/home";
import { mentorFor } from "@/content/mentors";
import { asset } from "@/content/assets";
import { ActivityCard, Bar, BarChart, Card, Chip, FaceStack, GoButton, HeroCard, HighlightLast, Icon, Slider, StatTile } from "@/components/ui/kit";
import { missionHref } from "./CampaignMap";
import { PlayShell } from "./PlayShell";
import { ArnoldBillboard } from "./ArnoldScreens";
import { MarketStrip } from "./MarketStrip";
import { ArenaCard } from "./ArenaCard";
import { ARENA_READY } from "@/lib/arena";
import { rivalFor, RIVALS } from "@/content/rivalFlirt";
import { demoOn } from "@/lib/campaign/unlocks";

const DAY_LETTERS = ["M", "T", "W", "T", "F", "S", "S"];
const fmtDay = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function HomeScreen({ campaign }: { campaign: CampaignIndex }) {
  return (
    <PlayShell tone="twilight" tab="home" calm>
      {(p) => <Home p={p} campaign={campaign} />}
    </PlayShell>
  );
}

function Home({ p, campaign }: { p: ProgressionState; campaign: CampaignIndex }) {
  const h = homeData(campaign, p);
  const day = today();
  const streak = liveStreak(p, day);
  const pct = h.playable ? Math.round((h.cleared / h.playable) * 100) : 0;
  const goal = DAILY_GOAL_XP[p.profile.dailyGoal];
  const week = missionWeek(p, day);
  const weekTotal = week.reduce((n, d) => n + d.count, 0);
  const met = h.worlds.filter((w) => w.state === "open" || w.state === "complete");

  return (
    <div className="home">
      {/* Live CoinGecko market first, above everything (owner 2026-12-12). A data credit, not a sponsorship. */}
      <MarketStrip />

      {/* The Arena right under the market, above everything else (owner 2026-12-13: it was hard to reach). */}
      {ARENA_READY && <ArenaCard campaign={campaign} p={p} where="home" />}

      <header className="home__hello">
        <span className="home__sollie">
          <img src={asset("sollie.face").file} alt="Sollie" />
        </span>
        <div className="home__hi">
          <h1>{p.profile.name ? `Hey, ${p.profile.name}!` : "Hey, you!"}</h1>
          <p className="home__sub">{h.next ? `World ${h.next.world.num} · ${h.next.world.title}` : "Every open world cleared"}</p>
        </div>
        <Chip icon={Icon.flame}>
          <span aria-label={`${streak} day streak`}>{streak}</span>
        </Chip>
      </header>

      {demoOn() && <JudgeTour />}

      <div className="home__hero">
        <Continue h={h} />
      </div>

      {/* Today's two daily things right after Continue (owner 2026-12-13: "organize the screen in order of priority"). */}
      <RivalCard p={p} />
      <QuestCard p={p} day={day} />

      <div className="home__stats">
        <StatTile href="/play/map" icon={Icon.target} tone="mint" label="Missions" value={h.cleared} unit="Total" sub={`of ${h.playable}`} />
        <StatTile href="/play/sollie" icon={Icon.bolt} label="XP" value={p.xp} unit="Total" sub={xpToday(p, day) >= goal ? "Daily goal ✓" : `${xpToday(p, day)}/${goal} today`} />
        <StatTile href="/play/sollie" icon={Icon.flame} tone="sun" label="Streak" value={streak} unit={streak === 1 ? "day" : "days"} sub={streak ? "in a row" : "Play today"} />
      </div>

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
          <span className="home__links">
            <Link className="cast-link" href="/play/learn">What you&apos;ll learn →</Link>
            <Link className="cast-link" href="/play/cast">Meet the cast →</Link>
          </span>
        </div>
        <div className="home__acts">
          {h.worlds.map((w) => (
            <WorldTile key={w.world.id} w={w} />
          ))}
        </div>
      </section>

      <Card className="home__island" label="Island progress">
        <div className="sx-card__head">
          <div>
            <h2 className="sx-title">Island progress</h2>
            <p className="sx-sub">{`${h.cleared} of ${h.playable} missions cleared`}</p>
          </div>
          <p className="home__pct">{pct}%</p>
        </div>
        <Slider value={pct / 100} label={`Island progress: ${h.cleared} of ${h.playable} missions cleared`} />
      </Card>

      <Card className="home__week" label="Your week">
        <div className="sx-card__head">
          <h2 className="sx-title">Your week</h2>
          <Chip tone={weekTotal ? "mint" : undefined}>{plural(weekTotal, "mission")}</Chip>
        </div>
        <BarChart
          compact={weekTotal === 0}
          label={`Missions you finished each day this week: ${week.map((d) => `${fmtDay(d.day)} ${d.count}`).join(", ")}`}
          data={week.map((d, i) => ({ key: d.day, label: DAY_LETTERS[i], value: d.count, highlight: d.isToday, faded: d.isFuture, title: `${fmtDay(d.day)}: ${plural(d.count, "mission")}` }))}
        />
        {weekTotal === 0 && <p className="sx-chart__empty">No missions yet this week. Finish one and its bar shows up here.</p>}
      </Card>

      {/* Arnold's live board (owner picked "Billboard + Arnold's Desk", 2026-12-11). Real CoinGecko data or "No signal". */}
      <ArnoldBillboard />

      <TopiaCard p={p} />
      <LearnCard campaign={campaign} />
    </div>
  );
}

/** Judge tour (/play?demo=1): the four things worth seeing in three minutes. */
const TOUR = [
  { href: "/play/desk", title: "Arnold's Desk", sub: "One real coin from CoinGecko, its chart and a question built from today's numbers." },
  { href: "/play/rival", title: "Daily Rival", sub: "Who's the better raider-hunter today? Same live-data questions, beat your rival's score." },
  { href: "/play/reading-charts/rc-04-moving-averages", title: "World 4: moving averages", sub: "Read a real chart and the averages on it." },
  { href: "/play/sollie#devnet", title: "Solana devnet achievement", sub: "Finish any mission, then record \"First steps\" on Solana devnet with your wallet. Test network, no real money." },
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
        <p className="sx-sub">New worlds show up here as soon as they open. Daily Rival is waiting meanwhile.</p>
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

/** The table of contents: everything the app teaches. */
function LearnCard({ campaign }: { campaign: CampaignIndex }) {
  const missions = campaign.worlds.reduce((n, w) => n + w.missions.length + (w.mastery ? 1 : 0), 0);
  return (
    <Card href="/play/learn" className="home__learn" label="What you'll learn">
      <div className="home__rival-row">
        <span className="home__learn-icon" aria-hidden>
          <svg viewBox="0 0 24 24"><path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5z" fill="#8b5cf6" /><path d="M13 4h5.5c.8 0 1.5.7 1.5 1.5v13c0 .8-.7 1.5-1.5 1.5H13z" fill="#c4b5fd" /><path d="M6.5 8h2.5M6.5 11h2.5M15.5 8h2M15.5 11h2" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" /></svg>
        </span>
        <div className="home__rival-text">
          <p className="sx-eyebrow">Table of contents</p>
          <h2 className="sx-title">What you&apos;ll learn</h2>
          <p className="sx-sub">{campaign.worlds.length} worlds, {missions} missions. See every lesson, from your first coin to on-chain data.</p>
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
          <p className="sx-sub">{waiting ? `${waiting} chest${waiting === 1 ? "" : "s"} waiting to open!` : "Earn chests in the Daily Quest, the Rival and CoinGecko Challenges."}</p>
        </div>
        <GoButton size="sm" tone="mint" />
      </div>
    </Card>
  );
}

/** Daily Quest: 8–10 mixed questions from everything learned so far. */
function QuestCard({ p, day }: { p: ProgressionState; day: string }) {
  const done = p.quests?.[day];
  const learned = Object.keys(p.missions).length;
  return (
    <Card href="/play/quest" className="home__quest" label="Daily Quest">
      <div className="home__rival-row">
        <span className="home__quest-icon" aria-hidden>{Icon.target}</span>
        <div className="home__rival-text">
          <p className="sx-eyebrow">Daily Quest</p>
          <h2 className="sx-title">{done ? `Done: ${done.correct} of ${done.total} right` : learned ? "Today's mixed questions" : "Unlocks after Mission 1.1"}</h2>
          <p className="sx-sub">{done ? "A new mix comes tomorrow." : learned ? `8–10 random questions from the ${learned} mission${learned === 1 ? "" : "s"} you've cleared.` : "Random questions from everything you've learned."}</p>
        </div>
        <GoButton size="sm" tone="mint" />
      </div>
    </Card>
  );
}

function RivalCard({ p }: { p: ProgressionState }) {
  const r = p.rival[rivalDay()];
  const t = rivalTally(p);
  const id = rivalFor(p.profile.gender, p.profile.rival);
  const name = RIVALS[id].name;
  const face = asset(`flat.${id}.face`).file;
  const [him, He] = id === "dario" ? ["him", "He"] : ["her", "She"];
  const head = !r ? `Beat ${name} today` : r.outcome === "win" ? `You beat ${him} ${r.score}–${r.rivalScore}` : r.outcome === "loss" ? `${He} won ${r.rivalScore}–${r.score}` : `Draw, ${r.score}–${r.rivalScore}`;
  return (
    <Card tone="dark" href="/play/rival" className="home__rival" label="Daily Rival">
      <div className="home__rival-row">
        {face && <img className="sx-face sx-face--lg" src={face} alt={`${name}, your rival`} />}
        <div className="home__rival-text">
          <p className="sx-eyebrow home__rival-eyebrow">Daily Rival</p>
          <h2 className="sx-title">{head}</h2>
          <p className="sx-sub">{!r ? "Who's the better raider-hunter today? Same questions, real market data." : "Come back tomorrow for a new one."}</p>
        </div>
        <GoButton size="sm" tone="mint" />
      </div>
      {t.played > 0 && (
        <div className="home__rival-tally">
          <Chip tone="mint">{plural(t.wins, "win")}</Chip>
          <Chip>{plural(t.losses, "loss", "losses")}</Chip>
          {t.draws > 0 && <Chip>{plural(t.draws, "draw")}</Chip>}
        </div>
      )}
    </Card>
  );
}
