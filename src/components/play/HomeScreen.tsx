"use client";
// Home: where you stand at a glance, built only from the UI kit and the real save.
// Layout follows the owner's learning-dashboard reference, drawn in our sticker style.
import type { CampaignIndex } from "@/lib/campaign/types";
import { DAILY_GOAL_XP, liveStreak, missionWeek, rivalTally, xpToday, type ProgressionState } from "@/lib/progression";
import { progression, rivalDay, today } from "@/lib/progressionStore";
import { homeData, type WorldCard } from "@/lib/home";
import { mentorFor } from "@/content/mentors";
import { asset } from "@/content/assets";
import { ActivityCard, Bar, BarChart, Card, Chip, FaceStack, GoButton, HeroCard, Highlight, Icon, Slider, StatTile, ThemeToggle } from "@/components/ui/kit";
import { missionHref } from "./CampaignMap";
import { PlayShell } from "./PlayShell";
import { rivalFor, RIVALS } from "@/content/rivalFlirt";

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
          <p className="home__sub">{h.next ? `World ${h.next.world.num} · ${h.next.world.title}` : "Every open world cleared"}</p>
        </div>
        <Chip icon={Icon.flame}>
          <span aria-label={`${streak} day streak`}>{streak}</span>
        </Chip>
      </header>

      <div className="home__hero">
        <Continue h={h} />
      </div>

      <div className="home__stats">
        <StatTile href="/play/map" icon={Icon.target} tone="mint" label="Missions" value={h.cleared} unit="Total" sub={`of ${h.playable}`} />
        <StatTile href="/play/sollie" icon={Icon.bolt} label="XP" value={p.xp} unit="Total" sub={xpToday(p, day) >= goal ? "Daily goal ✓" : `${xpToday(p, day)}/${goal} today`} />
        <StatTile href="/play/sollie" icon={Icon.flame} tone="sun" label="Streak" value={streak} unit={streak === 1 ? "day" : "days"} sub={streak ? "in a row" : "Play today"} />
      </div>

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
        <div className="home__acts">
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
      title={<HighlightLast text={mission.title} />}
      cta={h.fresh ? "Start" : "Continue"}
      art={art}
      artAlt={mentor ? `${mentor.name}, ${world.title} mentor` : ""}
    >
      <Chip tone="dark">{mastery ? "Mastery challenge" : `Mission ${mission.num} / ${world.missions.length}`}</Chip>
    </HeroCard>
  );
}

/** Puts the title's last word on a highlighter stripe. */
function HighlightLast({ text }: { text: string }) {
  const i = text.trimEnd().lastIndexOf(" ");
  if (i < 0) return <Highlight>{text}</Highlight>;
  return (
    <>
      {text.slice(0, i + 1)}
      <Highlight>{text.slice(i + 1)}</Highlight>
    </>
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
