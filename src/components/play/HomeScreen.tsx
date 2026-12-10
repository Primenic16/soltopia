"use client";
// Home: where you stand at a glance, built only from the UI kit and the real save.
// Layout follows the owner's learning-dashboard reference, drawn in our sticker style.
import type { CampaignIndex } from "@/lib/campaign/types";
import { DAILY_GOAL_XP, liveStreak, missionWeek, rivalTally, xpToday, type ProgressionState } from "@/lib/progression";
import { progression, rivalDay, today } from "@/lib/progressionStore";
import { homeData, type WorldCard } from "@/lib/home";
import { mentorFor } from "@/content/mentors";
import { asset } from "@/content/assets";
import { Bar, BarChart, Card, Chip, FaceStack, GoButton, HeroCard, Icon, StatTile, ThemeToggle } from "@/components/ui/kit";
import { missionHref } from "./CampaignMap";
import { PlayShell } from "./PlayShell";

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
      <div className="home__bar">
        <ThemeToggle value={p.profile.theme} onChange={(theme) => progression.setProfile({ theme })} />
      </div>
      <header className="home__hello">
        <span className="home__sollie">
          <img src={asset("sollie.idle").file} alt="Sollie" />
        </span>
        <div className="home__hi">
          <h1>{p.profile.name ? `Hey, ${p.profile.name}!` : "Hey, you!"}</h1>
          <div className="home__progress">
            <span>
              Island <b>{pct}%</b>
            </span>
            <Bar value={pct / 100} label={`Island progress: ${h.cleared} of ${h.playable} missions cleared`} />
          </div>
        </div>
        <Chip icon={Icon.flame}>
          <span aria-label={`${streak} day streak`}>{streak}</span>
        </Chip>
      </header>

      <div className="home__hero">
        <Continue h={h} />
      </div>

      <div className="home__stats">
        <StatTile icon={Icon.bolt} label="Total XP" value={p.xp} sub={xpToday(p, day) >= goal ? `Daily goal ${goal} XP ✓ (${xpToday(p, day)} today)` : `${xpToday(p, day)} of ${goal} XP daily goal`} />
        <StatTile icon={Icon.flame} tone="sun" label="Day streak" value={streak} sub={streak ? "days in a row" : "Play to start one"} />
      </div>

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

      <section className="sx-section home__worlds" aria-label="My worlds">
        <div className="sx-section__head">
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
        </div>
        <div className="sx-rail home__rail">
          {h.worlds.map((w) => (
            <WorldTile key={w.world.id} w={w} />
          ))}
        </div>
      </section>

      <RivalCard p={p} />
    </div>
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
      eyebrow={`${h.fresh ? "Start" : "Continue"} · World ${world.num}${mentor ? ` with ${mentor.name}` : ""}`}
      title={mission.title}
      art={art}
      artAlt={mentor ? `${mentor.name}, ${world.title} mentor` : ""}
    >
      <Chip tone="dark">{mastery ? "Mastery challenge" : `Mission ${mission.num} / ${world.missions.length}`}</Chip>
    </HeroCard>
  );
}

function WorldTile({ w }: { w: WorldCard }) {
  const mentor = mentorFor(w.world.id);
  const face = mentor ? asset(mentor.face).file : undefined;
  const reachable = w.state === "open" || w.state === "complete";
  const status = w.state === "coming-soon" ? "Coming soon" : w.state === "locked" ? "Locked" : w.state === "complete" ? "Cleared" : null;
  return (
    <Card
      href={reachable ? `/play/${w.world.id}` : undefined}
      world={w.world.id}
      className={`sx-world ${reachable ? "" : "is-locked"} ${w.state === "complete" ? "is-done" : ""}`}
      label={`World ${w.world.num}, ${w.world.title}: ${status ?? `${w.done} of ${w.total} missions`}`}
    >
      <div className="sx-world__top">
        <Chip tone={reachable ? undefined : "dark"}>World {w.world.num}</Chip>
        {face && <img className="sx-face sx-face--lg sx-world__face" src={face} alt="" />}
        {!reachable && <span className="sx-world__lock">{Icon.lock}</span>}
      </div>
      <div className="sx-world__body">
        <h3 className="sx-world__name">{w.world.title}</h3>
        <div className="sx-world__count">
          <span>
            <b>{w.done}</b> / {w.total}
          </span>
          {w.masteryDone ? (
            <span className="sx-world__mastered">
              {Icon.crown}Mastered
            </span>
          ) : (
            status && <span>{status}</span>
          )}
        </div>
        <Bar value={w.total ? w.done / w.total : 0} label={`${w.world.title}: ${w.done} of ${w.total}`} />
      </div>
    </Card>
  );
}

function RivalCard({ p }: { p: ProgressionState }) {
  const r = p.rival[rivalDay()];
  const t = rivalTally(p);
  const face = asset("rival.portrait").file;
  const head = !r ? "Beat Nathalie today" : r.outcome === "win" ? `You beat her ${r.score}–${r.rivalScore}` : r.outcome === "loss" ? `She won ${r.rivalScore}–${r.score}` : `Draw, ${r.score}–${r.rivalScore}`;
  return (
    <Card tone="dark" href="/play/rival" className="home__rival" label="Daily Rival">
      <div className="home__rival-row">
        {face && <img className="sx-face sx-face--lg" src={face} alt="Nathalie, your rival" />}
        <div className="home__rival-text">
          <p className="sx-eyebrow home__rival-eyebrow">Daily Rival</p>
          <h2 className="sx-title">{head}</h2>
          <p className="sx-sub">{!r ? "A new challenge every day, on real market data." : "Come back tomorrow for a new one."}</p>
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
