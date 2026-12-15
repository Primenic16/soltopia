"use client";
// Daily Rival: today's real-data questions (same for everyone, built on the
// server), played against a fictional rival's fixed score for the day.
import { ShareOnX } from "./ShareOnX";
import { celebrate } from "./MomentCard";
import { TopiaLine } from "./TopiaLine";
import { CoinGeckoSponsor } from "./CoinGecko";
import { useCallback, useEffect, useState } from "react";
import { FIGHT_TRACKS, setTrack } from "@/lib/music";
import type { QuestionStep } from "@/lib/lesson/types";
import type { Score } from "@/lib/lesson/engine";
import type { CampaignIndex } from "@/lib/campaign/types";
import { effectiveRoast, rivalTally, type RivalAward } from "@/lib/progression";
import { progression, useProgression } from "@/lib/progressionStore";
import { computeUnlocks } from "@/lib/campaign/unlocks";
import { rivalView, storyState } from "@/content/rival";
import { doorHint, rivalReward } from "@/content/rivalFlirt";
import { GENDERS, ONBOARDING_COPY } from "@/content/onboarding";
import { ArtSlot, TactileButton, Tape } from "@/components/ui";
import { Hud, OptionList, PlayShell } from "./PlayShell";
import { ARENA_READY } from "@/lib/arena";
import { ArnoldSays, MissionPlayer } from "./MissionPlayer";
import { PopIn } from "./Motion";
import { MyAvatar } from "@/components/Avatar";
import { Highlight, Icon, NextArrow, StatTile } from "@/components/ui/kit";
import { api } from "@/lib/api";
import { offerRivalReminder } from "@/lib/native";

type RivalData = { day: string; steps: QuestionStep[]; rivalCorrect: boolean[]; rivalScore: number; window: { from: string; to: string } };
type Load = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; data: RivalData };
type View = { kind: "lobby" } | { kind: "playing"; run: number } | { kind: "results"; score: Score; award: RivalAward };

const fmtDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString(undefined, { day: "numeric", month: "short" });

export function RivalScreen({ campaign }: { campaign: CampaignIndex }) {
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [view, setView] = useState<View>({ kind: "lobby" });
  // Level = the furthest world the player has reached; Nathalie only asks about those worlds.
  const prog = useProgression();
  const locks = computeUnlocks(campaign, prog).worlds;
  const level = Math.max(1, ...campaign.worlds.map((w, i) => (locks[w.id] === "open" || locks[w.id] === "complete" ? i + 1 : 1)));

  const fetchRival = useCallback(async () => {
    setLoad({ status: "loading" });
    try {
      const res = await fetch(api(`/api/rival?level=${level}`), { cache: "no-store" });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.error ?? "Live data unavailable");
      setLoad({ status: "ready", data: body as RivalData });
    } catch (e) {
      setLoad({ status: "error", message: e instanceof Error ? e.message : "Live data unavailable" });
    }
  }, [level]);
  useEffect(() => {
    // Fetch on mount; the effect only kicks off the request.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchRival();
  }, [fetchRival]);

  const playing = view.kind === "playing";
  // Fight music while the Daily Rival runs; the calm island loop in the lobby and results.
  useEffect(() => {
    setTrack(playing ? FIGHT_TRACKS.rival : "island");
  }, [playing]);
  return (
    <PlayShell tone="twilight" tab={playing ? undefined : ARENA_READY ? "arena" : "rival"}>
      {(p) => {
        const seed = load.status === "ready" ? Number(load.data.day.replaceAll("-", "")) : 0;
        const RIVAL = rivalView(p, campaign, seed);
        if (playing && load.status === "ready") {
          const d = load.data;
          return (
            <div className="rival-run">
              <MissionPlayer
                key={view.run}
                retry={false}
                exitLabel="Leave the Daily Rival"
                mission={{ id: `rival-${d.day}`, world: "rival", kind: "story", title: "Daily Rival", goal: "", steps: d.steps }}
                roast={effectiveRoast(p.profile)}
                reactor={RIVAL}
                onExit={() => setView({ kind: "lobby" })}
                onDone={(score) => {
                  const before = progression.get();
                  setView({ kind: "results", score, award: progression.rival(d.day, score.correct, score.total, d.rivalScore) });
                  celebrate(before, campaign);
                  void offerRivalReminder(); // store app only
                }}
              />
            </div>
          );
        }

        const tally = rivalTally(p);
        // Inside the Arena, the Daily Rival is one of its modes: back goes to the Arena.
        const header = <Hud p={p} campaign={campaign} back={ARENA_READY ? { href: "/play/arena", label: "Arena" } : undefined} />;

        if (load.status === "loading") {
          return (
            <>
              {header}
              <section className="rival" aria-busy="true">
                <p className="territory__eyebrow">Daily Rival</p>
                <h1 className="territory__title">Fetching today&apos;s market…</h1>
              </section>
            </>
          );
        }
        if (load.status === "error") {
          return (
            <>
              {header}
              <section className="rival">
                <p className="territory__eyebrow">Daily Rival</p>
                <h1 className="territory__title">Today&apos;s challenge didn&apos;t load</h1>
                <div className="live-error" role="alert">
                  <p>
                    {load.message} The Daily Rival only uses real market data, so it waits rather than making numbers up.
                  </p>
                  <TactileButton onClick={fetchRival}>Try again</TactileButton>
                </div>
              </section>
            </>
          );
        }

        const d = load.data;
        const official = p.rival[d.day];

        if (view.kind === "results") {
          const { score, award } = view;
          const you = official ? official.score : score.correct;
          const outcome = award.counted ? award.outcome : official?.outcome;
          return (
            <>
              {header}
              <section className="rival rival--results">
                <div className="rival__hero">
                  {outcome && <Tape as="h2" tone={outcome === "win" ? "gold" : outcome === "draw" ? "mint" : "pink"}>{outcome === "win" ? "You win!" : outcome === "draw" ? "Draw!" : `${RIVAL.they === "he" ? "He" : "She"} wins!`}</Tape>}
                  <p className="territory__eyebrow">Daily Rival · {fmtDay(d.day)}</p>
                  <h1 className="territory__title">
                    {outcome === "win" ? (
                      <>
                        You beat <Highlight>{RIVAL.name}!</Highlight>
                      </>
                    ) : outcome === "draw" ? (
                      <>
                        It&apos;s a <Highlight>draw</Highlight>
                      </>
                    ) : (
                      <>
                        {RIVAL.name} <Highlight>wins</Highlight> today
                      </>
                    )}
                  </h1>
                  <div className="rival__vs">
                    <div className={outcome === "win" ? "is-winner" : ""}>
                      <MyAvatar size={64} className="rival__me" />
                      <span>You</span>
                      <b>
                        {score.correct}/{score.total}
                      </b>
                    </div>
                    <i>VS</i>
                    <div className={outcome === "loss" ? "is-winner" : ""}>
                      <ArtSlot id={RIVAL.face} className="rival__face" decorative />
                      <span>{RIVAL.name}</span>
                      <b>
                        {d.rivalScore}/{d.steps.length}
                      </b>
                    </div>
                  </div>
                  {outcome && (
                    <PopIn delay={0.15} className="rival__react">
                      <ArtSlot id={RIVAL.react[outcome].art} alt={`${RIVAL.name} reacting`} />
                    </PopIn>
                  )}
                  <p className="rival__line">“{outcome ? RIVAL.react[outcome].line : RIVAL.intro}”</p>
                </div>
                <ol className="rival__table" aria-label="Question by question">
                  {d.steps.map((s, i) => {
                    const mine = score.firstTries.find((f) => f.id === s.id)?.correct;
                    return (
                      <li key={s.id}>
                        <span>Q{i + 1}</span>
                        <span className={mine ? "is-right" : "is-wrong"}>You {mine ? "✓" : "✗"}</span>
                        <span className={d.rivalCorrect[i] ? "is-right" : "is-wrong"}>{RIVAL.name} {d.rivalCorrect[i] ? "✓" : "✗"}</span>
                      </li>
                    );
                  })}
                </ol>
                <TopiaLine gain={award.topia} />
                {award.counted ? (
                  <ul className="results__lines">
                    {award.lines.map((l) => (
                      <li key={l.label}>
                        <span>{l.label}</span>
                        <b>+{l.xp} XP</b>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="results__note">Practice run: no XP. Today&apos;s official result stays {you}/{d.steps.length}.</p>
                )}
                <p className="results__note">
                  Record: {tally.wins} won · {tally.losses} lost · {tally.draws} drawn. New questions every day at 00:00 UTC.
                </p>
                {outcome === "win" && <ShareOnX className="results__share" />}
                <TactileButton big onClick={() => setView({ kind: "lobby" })}>
                  Done
                  <NextArrow />
                </TactileButton>
              </section>
            </>
          );
        }

        if (p.profile.gender === null) {
          return (
            <>
              {header}
              <section className="rival">
                <p className="territory__eyebrow">Daily Rival</p>
                <h1 className="territory__title">{ONBOARDING_COPY.askGender}</h1>
                <OptionList items={GENDERS} value={null} onPick={(gender) => progression.setProfile({ gender })} />
                <p className="onboard__note">{ONBOARDING_COPY.genderWhy}</p>
              </section>
            </>
          );
        }

        const hint = doorHint(RIVAL.id, storyState(p, campaign).chapter, RIVAL.level, seed);
        return (
          <>
            {header}
            <section className="rival rival--lobby">
              <div className="rival__hero">
                <p className="territory__eyebrow">Daily Rival · {fmtDay(d.day)}</p>
                <h1 className="territory__title">
                  {!official ? (
                    <>
                      Beat today&apos;s <Highlight>score</Highlight>
                    </>
                  ) : official.outcome === "win" ? (
                    <>
                      You won <Highlight>{official.score}–{official.rivalScore}</Highlight>
                    </>
                  ) : official.outcome === "draw" ? (
                    <>
                      A draw, <Highlight>{official.score}–{official.rivalScore}</Highlight>
                    </>
                  ) : (
                    <>
                      {RIVAL.name} won <Highlight>{official.rivalScore}–{official.score}</Highlight>
                    </>
                  )}
                </h1>
                {/* docs/STORY.md: your rival washed ashore too and wants the credit for catching the raiders. */}
                <p className="rival__ask">Who&apos;s the better raider-hunter today?</p>
                <div className="rival__duel">
                  <figure className="rival__side">
                    <MyAvatar size={72} className="rival__me" />
                    <figcaption>You</figcaption>
                  </figure>
                  <i className="rival__vs-badge">VS</i>
                  <figure className="rival__side rival__side--her">
                    <ArtSlot id={RIVAL.face} className="rival__portrait" alt={`${RIVAL.name} (fictional rival)`} />
                    <figcaption>
                      {RIVAL.name} <span className="rival__tag">Fictional rival</span>
                    </figcaption>
                  </figure>
                </div>
                {official ? <p className="rival__line">Rematch tomorrow: new questions at 00:00 UTC.</p> : <p className="rival__line">“{RIVAL.intro}”</p>}
                {hint && !p.profile.secretTipAt && (
                  <p className="rival__door">
                    <ArtSlot id="flat.door.closed" className="rival__door-art" decorative />
                    <span>“{hint.line}”</span>
                  </p>
                )}
                {!official && (
                  <p className="rival__target">
                    Score to beat <b>{d.rivalScore}</b>
                    <span>of {d.steps.length}</span>
                  </p>
                )}
              </div>
              {official ? (
                <div className="rival__done">
                  <p>
                    <b>Today: you {official.score}, {RIVAL.name} {official.rivalScore}.</b>{" "}
                    {official.outcome === "win" ? "You won." : official.outcome === "draw" ? "A draw." : `${RIVAL.name} won.`} Come back tomorrow for new questions.
                  </p>
                  <TactileButton big tone="ghost" onClick={() => setView({ kind: "playing", run: Date.now() })}>
                    Practice today&apos;s set (no XP)
                  </TactileButton>
                </div>
              ) : (
                <TactileButton big tone="mint" onClick={() => setView({ kind: "playing", run: Date.now() })}>
                  Play today&apos;s challenge
                  <NextArrow />
                </TactileButton>
              )}
              <div className="rival__record">
                <StatTile icon={Icon.crown} tone="mint" label="Won" value={tally.wins} />
                <StatTile icon={Icon.target} tone="lilac" label="Lost" value={tally.losses} />
                <StatTile icon={<span style={{ color: "#b87600", display: "contents" }}>{Icon.check}</span>} tone="sun" label="Drawn" value={tally.draws} />
              </div>
              {p.profile.secretTipAt && (
                <div className="secret-tip secret-tip--kept">
                  <p className="secret-tip__eyebrow">Your secret tip</p>
                  <h2>{rivalReward.title}</h2>
                  <p>{rivalReward.body}</p>
                </div>
              )}
              {/* Says what today's questions are really built from (critique 2026-12-12, #10). */}
              <ArnoldSays line={rivalDataLine(d.steps)} />
              <ul className="rival__facts">
                <li>{d.steps.length} questions from real CoinGecko data, {fmtDay(d.window.from)} to {fmtDay(d.window.to)} (UTC).</li>
                <li>Everyone gets the same questions today. Your first finished run is your official score.</li>
              </ul>
              <CoinGeckoSponsor what="Daily Rival, powered by" />
            </section>
          </>
        );
      }}
    </PlayShell>
  );
}

/** Arnold's note on today's set, from what the questions actually use. */
function rivalDataLine(steps: { chart?: unknown; table?: unknown; visual?: unknown; kind: string }[]): string {
  const charts = steps.some((s) => s.chart || s.kind === "chart-pick");
  const numbers = steps.some((s) => s.table || s.visual || s.kind === "bar-pick");
  const what = charts && numbers ? "real daily candles and market numbers" : charts ? "real daily candles" : "real market numbers: caps, supply and prices";
  return `Today's questions use ${what}. Same data for everyone.`;
}
