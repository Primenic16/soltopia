"use client";
import { ARNOLD_TRAIL } from "@/content/story";
import { ProChart } from "@/components/chart/ProChart";
import { charactersIn } from "@/content/cast";
import { CoinGeckoCredit, SeeOnCoinGecko, coinPage } from "./CoinGecko";
import { LiveSource } from "./LiveSource";
import { BEACH_KEYS, BeachStage, MeetStage } from "./MeetStage";
import { sollieScale } from "@/content/scale";
import type { CSSProperties } from "react";
import type { Mentor } from "@/content/mentors";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { isQuestion, type CardTv, type DataTable, type Mission, type Phase, type QuestionStep, type Step } from "@/lib/lesson/types";
import * as engine from "@/lib/lesson/engine";
import { arrangeSteps, attemptSeed } from "@/lib/lesson/arrange";
import type { RoastLevel } from "@/lib/progression";
import { sollieLine } from "@/content/sollie";
import { useProgression } from "@/lib/progressionStore";
import { RIVALS, rivalFor } from "@/content/rivalFlirt";
import { ARNOLD } from "@/content/arnold";
import { CandleChart } from "@/components/chart/CandleChart";
import { Bars, VisualView } from "@/components/chart/Visuals";
import { FillView, MatchView, OrderView } from "@/components/play/Exercises";
import { ArtSlot, ProgressBar, TactileButton, Tape, VolumeControl } from "@/components/ui";
import { kaching, play } from "@/lib/sound";
import { ReactBubble, type Reactor } from "./Motion";
import { HighlightLast, NextArrow } from "@/components/ui/kit";
import { CardArt } from "@/components/cardart/CardArt";
import { api } from "@/lib/api";

const PHASE_LABEL: Record<Phase, string> = { learn: "Learn", practise: "Practise", conquer: "Conquer" };

type LiveState = { status: "idle" | "loading" | "error"; message?: string };

export function MissionPlayer({
  mission,
  roast,
  onExit,
  onDone,
  retry = true,
  exitLabel = "Leave mission",
  mentor,
  reactor = mentor,
}: {
  mission: Mission;
  roast: RoastLevel;
  onExit: () => void;
  onDone: (s: engine.Score) => void;
  /** Bring missed questions back once (lessons). Off for the Daily Rival. */
  retry?: boolean;
  exitLabel?: string;
  /** The world's mentor opens the mission on its first lesson card. */
  mentor?: Mentor;
  /** Who reacts to each answer (the mentor by default; Nathalie in the Daily Rival). */
  reactor?: Reactor;
}) {
  // Answer order is shuffled once per attempt (critique #3), so "always tap A" stops working.
  const [seed] = useState(() => attemptSeed(mission.id));
  const [state, setState] = useState(() => engine.start(arrangeSteps(mission.steps, seed), { retry }));
  const [live, setLive] = useState<LiveState>({ status: "idle" });
  const step = engine.current(state);

  const loadLive = useCallback(async () => {
    const s = engine.current(state);
    if (!s || s.kind !== "live") return;
    setLive({ status: "loading" });
    try {
      const res = await fetch(api(`/api/challenge?id=${s.challenge}${s.focus ? `&focus=${encodeURIComponent(s.focus)}` : ""}`), { cache: "no-store" });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.error ?? "Live data unavailable");
      setState((prev) => engine.expandLive(prev, arrangeSteps(body.steps as QuestionStep[], `${seed}:live`) as QuestionStep[]));
      setLive({ status: "idle" });
      play("data");
    } catch (e) {
      setLive({ status: "error", message: e instanceof Error ? e.message : "Live data unavailable" });
    }
  }, [state, seed]);

  // Answer sound, once per answer.
  const fb = state.feedback;
  useEffect(() => {
    if (fb) {
      if (fb.correct) kaching();
      else play("wrong");
    }
  }, [fb]);

  const reported = useRef(false);
  useEffect(() => {
    if (!reported.current && engine.finished(state)) {
      reported.current = true; // report once, even if React re-runs the effect
      onDone(engine.score(state));
    }
  }, [state, onDone]);

  // The "what do you already know?" pick on a card (keyed by queue position, so it resets per card).
  const [asked, setAsked] = useState<{ pos: number; pick: number } | null>(null);
  const pick = asked && asked.pos === state.pos ? asked.pick : null;
  const advance = () => setState((s) => engine.next(s));
  const give = (v: string | number) => setState((s) => engine.answer(s, v));

  if (!step) return null;

  return (
    <div className="mission" data-phase={step.phase} data-world={mission.world}>
      <header className="mission__top">
        <TactileButton tone="ghost" onClick={onExit} aria-label={exitLabel} className="mission__close">
          ✕
        </TactileButton>
        <ProgressBar value={engine.progressRatio(state)} label="Mission progress" />
        <span className={`mission__phase is-${step.phase}`}>{PHASE_LABEL[step.phase]}</span>
        <VolumeControl className="mission__sound" />
      </header>

      <main className="mission__body" key={`${step.id}-${state.pos}`}>
        {step.kind === "card" && <CardView step={step} mentor={state.pos === 0 || (step.kind === "card" && step.say && !step.who) ? mentor : undefined} world={mission.world} pick={pick} onPick={(i) => setAsked({ pos: state.pos, pick: i })} />}
        {step.kind === "live" && <LiveIntro step={step} live={live} onLoad={loadLive} world={mission.world} />}
        {isQuestion(step) && <QuestionView step={step} state={state} onAnswer={give} reactor={reactor} />}
      </main>

      {state.feedback && step.kind !== "card" && step.kind !== "live" && (
        <Feedback step={step} correct={state.feedback.correct} explain={state.feedback.explain} roast={roast} world={mission.world} onNext={advance} />
      )}
      {step.kind === "card" && (
        <footer className="mission__foot">
          <TactileButton big onClick={advance} autoFocus disabled={!!step.ask && pick === null}>
            {step.ask && pick === null ? "Pick an answer" : "Got it"}
            <NextArrow />
          </TactileButton>
        </footer>
      )}
    </div>
  );
}

/** A real historical image on an old TV "from another dimension": scan lines, glow, static when the file isn't there yet. */
export function TvScreen({ tv }: { tv: CardTv }) {
  const [missing, setMissing] = useState(false);
  return (
    <figure className="tv">
      <div className="tv__set">
        <div className="tv__screen">
          {missing ? (
            <div className="tv__static" role="img" aria-label={`${tv.alt} (image coming)`}>
              <span>NO SIGNAL</span>
              <small>{tv.alt}</small>
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={tv.src} alt={tv.alt} onError={() => setMissing(true)} />
          )}
          <div className="tv__lines" aria-hidden />
          <div className="tv__glow" aria-hidden />
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="tv__frame" src="/art/ui/tv_island_v2.webp" alt="" aria-hidden />
      </div>
      <figcaption className="tv__caption">
        {tv.caption && <span>{tv.caption} </span>}
        <a href={tv.sourceUrl} target="_blank" rel="noopener noreferrer">
          {tv.credit} ↗
        </a>
      </figcaption>
    </figure>
  );
}

/** **words** in bold. */
const boldInline = (t: string): ReactNode[] =>
  t.split(/(\*\*[^*]+\*\*)/g).map((part, i) => (part.startsWith("**") && part.endsWith("**") && part.length > 4 ? <b key={i}>{part.slice(2, -2)}</b> : <Fragment key={i}>{part}</Fragment>));

/** Bold terms, and anything in quotes in italics: whenever anyone speaks, it reads as speech. */
const speechInline = (t: string): ReactNode[] =>
  t.split(/("[^"\n]+"|“[^”\n]+”|(?<=^|[\s(])'[^\n]+?[.!?,…]'(?=\s|$)|‘[^’\n]+’)/g).map((part, i) => (/^["“'‘]/.test(part) && part.length > 2 ? <em key={i} className="say-inline">{boldInline(part)}</em> : <Fragment key={i}>{boldInline(part)}</Fragment>));

// "Sollie: \"...\"", "Sollie leans in: \"...\"", "Your friend says: \"...\"", "Lea's friend says: ..."
const SPEECH = /(?<=^|\n|[.!?…]["”]?\s)((?:Your friend|[A-Z][a-z]+(?:['’]s)?)(?: [a-z][^:."“\n]{0,40})?):\s*("[^"\n]+"|“[^”\n]+”|'[^\n]+?[.!?,…]'(?=\s|$)|‘[^’\n]+’)/g;
const NOT_SPEAKERS = new Set(["Not", "Why", "Tip", "Note", "Answer", "Example", "Rule", "Remember"]);

/** Splits a paragraph into plain parts and speech parts (who + the quoted line). */
export function splitSpeech(text: string): { who?: string; text: string }[] {
  const out: { who?: string; text: string }[] = [];
  let at = 0;
  for (const m of text.matchAll(SPEECH)) {
    if (NOT_SPEAKERS.has(m[1].split(" ")[0])) continue;
    const before = text.slice(at, m.index).trim();
    if (before) out.push({ text: before });
    out.push({ who: m[1], text: m[2] });
    at = m.index! + m[0].length;
  }
  const rest = text.slice(at).trim();
  if (rest || !out.length) out.push({ text: rest || text });
  return out;
}

/** Card text: lines starting "- " become bullets ("- Term: rest" bolds the term); **words** are bold. */
export function RichText({ text, className, inlineOnly }: { text: string; className?: string; inlineOnly?: boolean }) {
  const inline = speechInline;
  // Inside a sentence (e.g. after "Why it matters:"), plain text stays inline so no <p> nests in a <p>.
  if (inlineOnly && !text.split("\n").some((l) => l.startsWith("- "))) return <>{inline(text)}</>;
  const blocks: ReactNode[] = [];
  let bullets: string[] = [];
  let para: string[] = [];
  const flushPara = () => {
    // Speech ("Sollie: \"...\"") gets its own spaced line in italics (owner, 2026-12-11).
    if (para.length)
      for (const part of splitSpeech(para.join("\n")))
        blocks.push(
          part.who !== undefined ? (
            <p key={blocks.length} className="card__say">
              <span className="card__say-who">{part.who}</span>
              <em>{boldInline(part.text)}</em>
            </p>
          ) : (
            <p key={blocks.length} className={className}>{inline(part.text)}</p>
          ),
        );
    para = [];
  };
  const flushBullets = () => {
    if (bullets.length)
      blocks.push(
        <ul key={blocks.length} className="card__bullets">
          {bullets.map((b, i) => {
            const m = /^([^:*]{1,40}):\s(.*)$/.exec(b);
            return <li key={i}>{m && !b.startsWith("**") ? <><b>{m[1]}:</b> {inline(m[2])}</> : inline(b)}</li>;
          })}
        </ul>,
      );
    bullets = [];
  };
  for (const line of text.split("\n")) {
    if (line.startsWith("- ")) {
      flushPara();
      bullets.push(line.slice(2));
    } else {
      flushBullets();
      para.push(line);
    }
  }
  flushPara();
  flushBullets();
  return <>{blocks}</>;
}

function CardView({ step, mentor, world, pick, onPick }: { step: Extract<Step, { kind: "card" }>; mentor?: Mentor; world: string; pick: number | null; onPick: (i: number) => void }) {
  return (
    <article className="lesson-card">
      {step.demo ? (
        <CandleChart candles={step.demo.candles} labels={step.demo.labels} illustration />
      ) : step.tv ? (
        <TvScreen tv={step.tv} />
      ) : (
        step.art && (step.art.endsWith(".meet") && mentor ? (
          // "Meet <mentor>" cards: Sollie brings you to the mentor, so show the two of them.
          <MeetStage mentor={mentor} world={world} />
        ) : BEACH_KEYS.has(step.art) ? (
          <BeachStage art={step.art} />
        ) : (
          <CardArt id={step.art} title={step.title} body={step.body} className="card__art" />
        ))
      )}
      <h1 className="card__title">
        <HighlightLast text={step.title} />
      </h1>
      <RichText text={step.body} className="card__text" />
      {!step.art?.endsWith(".meet") && charactersIn(`${step.title} ${step.body}`, step.ask || mentor ? mentor?.name : undefined).length > 0 && (
        // Mentors and islanders named on the card pop in, so the story has faces (owner, 2026-12-11).
        <div className="card__islanders" aria-hidden>
          {charactersIn(`${step.title} ${step.body}`, step.ask || mentor ? mentor?.name : undefined).map((ch) => (
            <figure key={ch.key} className={`card__islander card__islander--${ch.kind}`}>
              <span className="card__islander-face">
                <ArtSlot id={ch.art} decorative />
              </span>
              <figcaption>
                <b>{ch.name}</b>
                <span>{ch.about}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      )}
      {step.why && (
        <p className="card__why">
          <b>Why it matters:</b> <RichText text={step.why} inlineOnly />
        </p>
      )}
      {step.ask && <CardSpeaker step={step} mentor={mentor} />}
      {step.ask && (
        <div className="card__ask">
          <p className="card__ask-prompt">
            <RichText text={step.ask.prompt} inlineOnly />
          </p>
          <div className="card__ask-options" role="group" aria-label={step.ask.prompt}>
            {step.ask.options.map((o, i) => (
              <TactileButton key={i} tone={pick === i ? "mint" : "ghost"} onClick={() => onPick(i)} aria-pressed={pick === i}>
                {o.label}
              </TactileButton>
            ))}
          </div>
          {pick !== null && (
            <div className="card__ask-reply" aria-live="polite">
              {mentor ? <MentorSays mentor={mentor} line={step.ask.options[pick].reply} side="left" face /> : <p className="card__text">{step.ask.options[pick].reply}</p>}
              {step.ask.options[pick].skipTest && (
                <Link className="ui-btn ui-btn--ghost" href={`/play/${world}/test`}>
                  Take the skip test
                </Link>
              )}
            </div>
          )}
        </div>
      )}
      {step.links && (
        <ul className="card__links">
          {step.links.map((l) => (
            <li key={l.url}>
              <a href={l.url} target="_blank" rel="noopener noreferrer">
                <b>{l.name}</b>
                <span>{l.note}</span>
                <small>{l.url.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, "")} ↗</small>
              </a>
            </li>
          ))}
        </ul>
      )}
      {!step.ask && <CardSpeaker step={step} mentor={mentor} />}
    </article>
  );
}

function LiveIntro({ step, live, onLoad, world }: { step: Extract<Step, { kind: "live" }>; live: LiveState; onLoad: () => void; world: string }) {
  return (
    <article className="lesson-card lesson-card--live">
      <p className="card__eyebrow">Real market challenge</p>
      <h1 className="card__title">{step.title}</h1>
      <p className="card__text">{step.intro}</p>
      {/* Arnold follows the money trail up the mountain, one line per world (content/story.ts). */}
      <ArnoldSays line={ARNOLD_TRAIL[world] ? `${ARNOLD.lines.liveIntro} ${ARNOLD_TRAIL[world]}` : ARNOLD.lines.liveIntro} />
      {live.status === "error" ? (
        <div className="live-error" role="alert">
          <p>
            <b>Live data didn&apos;t load.</b> {live.message} We never swap in made-up numbers, so this challenge waits for real data.
          </p>
          <TactileButton onClick={onLoad}>Try again</TactileButton>
        </div>
      ) : (
        <TactileButton big tone="mint" onClick={onLoad} disabled={live.status === "loading"} autoFocus>
          {live.status === "loading" ? "Fetching live data…" : "Load the real market"}
        </TactileButton>
      )}
      <CoinGeckoCredit live lead="Live market data from" />
    </article>
  );
}

/** Right answers in a row, and misses in a row, at the end of the run so far. */
function runStreak(attempts: engine.LessonState["attempts"]) {
  let streak = 0;
  let misses = 0;
  for (let i = attempts.length - 1; i >= 0; i--) {
    if (attempts[i].correct && misses === 0) streak++;
    else if (!attempts[i].correct && streak === 0) misses++;
    else break;
  }
  return { streak, misses };
}

function QuestionView({ step, state, onAnswer, reactor }: { step: QuestionStep; state: engine.LessonState; onAnswer: (v: string | number) => void; reactor?: Reactor }) {
  const answered = state.feedback;
  const who = reactor?.live ? reactor.live(runStreak(state.attempts)) : reactor;
  return (
    <article className={`question question--${step.kind}`}>
      {who && <ReactBubble who={who} mood={answered ? (answered.correct ? "cheer" : "wrong") : "think"} />}
      <h1 className="question__prompt">{step.prompt}</h1>
      {/* Live questions (Desk, Rival, challenges): tap for "Live from CoinGecko · <dataset> · updated N min ago". */}
      {step.data && (
        <LiveSource variant="chip" endpoint={step.data.endpoint} fetchedAt={step.data.fetchedAt} className="question__live">
          Live CoinGecko data
        </LiveSource>
      )}
      {(step.kind === "choice" || step.kind === "chart-pick") && step.chart && !step.chart.illustration && step.data ? (
        // CoinGecko questions get the pro chart: timeframes, indicators, crosshair (owner, 2026-12-11).
        <ProChart
          candles={step.chart.candles}
          candleSize={step.data.candleSize}
          coin={step.data.coin}
          coinName={step.data.coinName}
          hidden={!!step.chart.nameHidden && !answered}
          highlight={step.chart.highlight}
          onPick={step.kind === "chart-pick" && !answered ? onAnswer : undefined}
          picked={step.kind === "chart-pick" && answered ? Number(answered.given) : undefined}
          correct={step.kind === "chart-pick" && answered ? step.answer : undefined}
        />
      ) : (step.kind === "choice" || step.kind === "chart-pick") && step.chart ? (
        <CandleChart
          candles={step.chart.candles}
          highlight={step.chart.highlight}
          illustration={step.chart.illustration}
          onPick={step.kind === "chart-pick" && !answered ? onAnswer : undefined}
          picked={step.kind === "chart-pick" && answered ? Number(answered.given) : undefined}
          correct={step.kind === "chart-pick" && answered ? step.answer : undefined}
        />
      ) : null}
      {step.kind !== "chart-pick" && step.visual && <VisualView visual={step.visual} tag={liveTag(step.data)} />}
      {step.kind !== "chart-pick" && step.table && <DataTableView table={step.table} />}
      {step.kind === "chart-pick" && !answered && <p className="question__hint">Tap a candle on the chart.</p>}
      {step.kind === "bar-pick" && (
        <figure className="viz">
          <span className="viz__tag">{liveTag(step.data)}</span>
          <Bars bars={step.bars} onPick={answered ? undefined : onAnswer} picked={answered ? Number(answered.given) : undefined} correct={answered ? step.answer : undefined} />
          {!answered && <figcaption className="viz__note">Tap a bar.</figcaption>}
        </figure>
      )}
      {step.kind === "match" && <MatchView step={step} answered={answered} onAnswer={onAnswer} />}
      {step.kind === "order" && <OrderView step={step} answered={answered} onAnswer={onAnswer} />}
      {step.kind === "fill" && <FillView step={step} answered={answered} onAnswer={onAnswer} />}
      {step.kind === "choice" && (
        <div className="choices" role="group" aria-label="Answers">
          {step.choices.map((c) => {
            const isGiven = answered && answered.given === c.id;
            const isRight = answered && c.id === step.answer;
            return (
              <button
                key={c.id}
                type="button"
                className={`choice ${isRight ? "is-right" : ""} ${isGiven && !answered.correct ? "is-wrong" : ""}`}
                disabled={Boolean(answered)}
                data-sfx="none" // the answer sound plays instead
                onClick={() => onAnswer(c.id)}
              >
                {c.label}
              </button>
            );
          })}
        </div>
      )}
    </article>
  );
}

/** "Live · CoinGecko · 14:05" on a live question's data panel; "Real data" otherwise. */
function liveTag(d: { provider: string; fetchedAt: string } | undefined): string {
  if (!d?.fetchedAt) return "Real data";
  const t = new Date(d.fetchedAt);
  return Number.isFinite(t.getTime()) ? `Live · ${d.provider} · ${t.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "Real data";
}

function DataTableView({ table }: { table: DataTable }) {
  const cols = table.columns.length;
  return (
    <figure className="datatable">
      <table className="datatable__table">
        <thead>
          <tr>
            {table.columns.map((c, i) => (
              <th key={i} scope="col">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((r, i) => (
            <tr key={i}>
              {r.cells.map((c, j) => (
                <td key={j}>
                  {c}
                  {j === 0 && r.bar !== undefined && (
                    <span className="datatable__bar" aria-hidden style={{ width: `${Math.max(2, Math.min(1, r.bar) * 100)}%` }} />
                  )}
                </td>
              ))}
              {r.cells.length < cols && <td colSpan={cols - r.cells.length} />}
            </tr>
          ))}
        </tbody>
      </table>
      {/* Phones: each row becomes a small card, so no column (like market cap) is cut off (critique #4). */}
      <ul className="datatable__cards">
        {table.rows.map((r, i) => (
          <li key={i}>
            <b className="datatable__name">
              {r.cells[0]}
              {r.bar !== undefined && <span className="datatable__bar" aria-hidden style={{ width: `${Math.max(2, Math.min(1, r.bar) * 100)}%` }} />}
            </b>
            <dl style={{ "--n": Math.max(1, r.cells.length - 1) } as CSSProperties}>
              {r.cells.slice(1).map((c, j) => (
                <div key={j}>
                  <dt>{table.columns[j + 1]}</dt>
                  <dd>{shortNumber(String(c))}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
      {table.note && <figcaption className="datatable__note">{table.note}</figcaption>}
    </figure>
  );
}

/** "$7.5 billion" → "$7.5B", "447.0 million" → "447.0M" (only the words; the numbers stay as given). */
export const shortNumber = (s: string) => s.replace(/\s?(thousand|million|billion|trillion)\b/gi, (_, w: string) => ({ thousand: "K", million: "M", billion: "B", trillion: "T" })[w.toLowerCase() as "thousand"]);

function Feedback({ step, correct, explain, roast, world, onNext }: { step: QuestionStep; correct: boolean; explain: string; roast: RoastLevel; world: string; onNext: () => void }) {
  const prof = useProgression().profile;
  const rival = rivalFor(prof.gender, prof.rival);
  const line = useMemo(() => sollieLine(roast, correct, step.id, { world, rival: RIVALS[rival].name }), [roast, correct, step.id, world, rival]);
  const when = step.data ? new Date(step.data.fetchedAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : null;
  return (
    <section className={`feedback ${correct ? "is-right" : "is-wrong"}`} role="status" aria-live="polite">
      <div className="feedback__head">
        <ArtSlot id={correct ? "sollie.correct" : "sollie.wrong"} className="feedback__sollie" decorative />
        <div>
          <Tape tone={correct ? "mint" : "pink"}>{correct ? "Correct!" : "Not quite!"}</Tape>
          <p className="feedback__line">“{line}”</p>
        </div>
      </div>
      <p className="feedback__explain">{explain}</p>
      {step.data && (
        <div className="feedback__data">
          <ArtSlot id={ARNOLD.art} className="arnold__face" decorative />
          <p className="feedback__source">
            <b>{ARNOLD.name}:</b> {ARNOLD.lines.liveLoaded} Real data from CoinGecko: {step.data.coinName}
            {step.data.candleSize ? `, ${step.data.candleSize} candles` : ""}, fetched {when}.
          </p>
        </div>
      )}
      {step.data && <SeeOnCoinGecko coin={step.data.coin} coinName={step.data.coinName} />}
      <TactileButton big tone={correct ? "mint" : "danger"} onClick={onNext} autoFocus>
        Continue
        <NextArrow />
      </TactileButton>
    </section>
  );
}

/** Arnold the Gekko next to a short line, shown wherever real market data is on screen. */
export function MentorSays({ mentor, line, side = "left", face = false }: { mentor: Mentor; line: string; side?: "left" | "right"; face?: boolean }) {
  return (
    <div className={`arnold mentor mentor--${mentor.tone} mentor--${side}${face ? " mentor--face" : ""}`}>
      {face ? (
        <ArtSlot id={mentor.face} className="arnold__art" decorative />
      ) : (
        <ArtSlot id={mentor.art} className="arnold__art" alt={`${mentor.name}, ${mentor.role.toLowerCase()}`} />
      )}
      <p className="arnold__bubble">
        <b>{mentor.name}</b>
        {line}
      </p>
    </div>
  );
}

/** The speech bubble on a card: Sollie or Arnold when the card says so, else the mentor (on the first card, or any card with a line). */
function CardSpeaker({ step, mentor }: { step: Extract<Step, { kind: "card" }>; mentor?: Mentor }) {
  if (step.who === "arnold" && step.say) return <ArnoldSays line={step.say} />;
  if (step.who === "sollie" && step.say)
    return (
      <div className="arnold arnold--sollie">
        <ArtSlot id="sollie.idle" className="arnold__art" alt="Sollie the dodo" />
        <p className="arnold__bubble">
          <b>Sollie</b>
          {step.say}
        </p>
      </div>
    );
  return mentor ? <MentorSays mentor={mentor} line={step.say ?? mentor.lines.lesson} side="right" face /> : null;
}

export function ArnoldSays({ line }: { line: string }) {
  return (
    <div className="arnold">
      <ArtSlot id={ARNOLD.art} className="arnold__art" alt={`${ARNOLD.name} the gecko, ${ARNOLD.role.toLowerCase()}`} />
      <p className="arnold__bubble">
        <b>{ARNOLD.name}</b>
        {line}
      </p>
    </div>
  );
}

