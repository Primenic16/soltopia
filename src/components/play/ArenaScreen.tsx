"use client";
// Arena (owner 2026-12-13): timed quiz battles. Step 1: mentor fights (bots), one per world, open once
// the world is unlocked. 7 questions, 10 s each; a right answer scores more the faster it comes.
// Player-vs-player needs X sign-in and Supabase (step 2 and 3, see notes ARENA_PLAN.md).
import { useEffect, useMemo, useRef, useState } from "react";
import type { CampaignIndex } from "@/lib/campaign/types";
import type { ChoiceStep } from "@/lib/lesson/types";
import { computeUnlocks } from "@/lib/campaign/unlocks";
import { progression, useProgression } from "@/lib/progressionStore";
import { readTopia } from "@/lib/topia";
import { ARENA, ARENA_MENTORS, arenaMentor, botAnswer, outcomeOf, points, readArena, seeded, type ArenaAward, type ArenaMentor, type ArenaOutcome } from "@/lib/arena";
import { MENTORS } from "@/content/mentors";
import { ArtSlot, TactileButton, Tape } from "@/components/ui";
import { Highlight, NextArrow } from "@/components/ui/kit";
import { MyAvatar } from "@/components/Avatar";
import { Hud, PlayShell } from "./PlayShell";
import { ShareOnX } from "./ShareOnX";

type Turn = { you: { choice: string | null; ms: number; pts: number }; them: { correct: boolean; ms: number; pts: number } };
type View =
  | { kind: "hub" }
  | { kind: "mentors" }
  | { kind: "loading"; world: string }
  | { kind: "error"; world: string; message: string }
  | { kind: "match"; world: string; seed: string; questions: ChoiceStep[] }
  | { kind: "result"; world: string; questions: ChoiceStep[]; turns: Turn[]; outcome: ArenaOutcome; award: ArenaAward };

const total = (turns: Turn[], who: "you" | "them") => turns.reduce((a, t) => a + t[who].pts, 0);

export function ArenaScreen({ campaign }: { campaign: CampaignIndex }) {
  const [view, setView] = useState<View>({ kind: "hub" });

  async function start(world: string) {
    const seed = `${Date.now().toString(36)}`;
    setView({ kind: "loading", world });
    try {
      const res = await fetch(`/api/arena?world=${world}&seed=${seed}`);
      const body = await res.json();
      if (!res.ok) throw new Error(body?.error ?? "The fight didn't load.");
      setView({ kind: "match", world, seed, questions: body.questions });
    } catch (e) {
      setView({ kind: "error", world, message: e instanceof Error ? e.message : "The fight didn't load." });
    }
  }

  return (
    <PlayShell tone="twilight" tab={view.kind === "match" ? undefined : "home"} calm={view.kind === "match"}>
      {(p) => {
        if (view.kind === "match")
          return (
            <Match
              key={view.seed}
              mentor={arenaMentor(view.world)!}
              questions={view.questions}
              seed={view.seed}
              onQuit={() => setView({ kind: "mentors" })}
              onDone={(turns) => {
                const outcome = outcomeOf(total(turns, "you"), total(turns, "them"));
                setView({ kind: "result", world: view.world, questions: view.questions, turns, outcome, award: progression.arenaFight(view.world, outcome) });
              }}
            />
          );
        const t = readTopia(p.topia);
        const a = readArena(t);
        const unlocks = computeUnlocks(campaign, p);
        return (
          <>
            <Hud p={p} campaign={campaign} back={view.kind === "hub" ? undefined : { href: "/play/arena", label: "Arena" }} />
            <section className="arena">
              {view.kind === "hub" && (
                <>
                  <p className="territory__eyebrow">Arena</p>
                  <h1 className="territory__title">
                    Quiz <Highlight>battles</Highlight>
                  </h1>
                  <p className="arena__lede">
                    {ARENA.questions} questions, {ARENA.secondsPerQuestion} seconds each. A right answer scores more the faster you give it. Highest score wins.
                  </p>
                  <div className="arena__modes">
                    <button type="button" className="arena__mode arena__mode--mentor" onClick={() => setView({ kind: "mentors" })}>
                      <b>Fight a mentor</b>
                      <span>Beat each world&apos;s mentor for $TOPIA and gear that boosts your earnings.</span>
                    </button>
                    <div className="arena__mode arena__mode--pvp" aria-disabled>
                      <b>Find a player</b>
                      <span>Battle real players. Coming soon: it needs sign-in with X.</span>
                    </div>
                  </div>
                  <div className="arena__record">
                    <span>
                      <b>{a.wins}</b> won
                    </span>
                    <span>
                      <b>{a.losses}</b> lost
                    </span>
                    <span>
                      <b>{a.draws}</b> drawn
                    </span>
                  </div>
                  <GearRack owned={t.owned} equipped={a.gear} />
                </>
              )}
              {view.kind === "mentors" && (
                <>
                  <p className="territory__eyebrow">Arena · Mentors</p>
                  <h1 className="territory__title">
                    Pick your <Highlight>opponent</Highlight>
                  </h1>
                  <ul className="arena__mentors">
                    {ARENA_MENTORS.map((m, i) => {
                      const who = MENTORS[m.world];
                      const w = campaign.worlds.find((x) => x.id === m.world);
                      const state = unlocks.worlds[m.world];
                      const open = state === "open" || state === "complete";
                      const beaten = t.owned.includes(m.gear.id);
                      return (
                        <li key={m.world} className={`arena__foe ${open ? "" : "is-locked"}`}>
                          {who && <ArtSlot id={who.face} className="arena__face" alt={who.name} />}
                          <div className="arena__foe-text">
                            <b>{who?.name ?? m.world}</b>
                            <span>
                              World {i + 1}: {w?.title}
                            </span>
                            <span className="arena__prize">{!open ? "Unlock this world to fight" : beaten ? `Beaten · rematch win +${ARENA.rematchWin} $TOPIA` : `First win: +${ARENA.firstWin} $TOPIA and ${m.gear.name}`}</span>
                          </div>
                          {open && (
                            <TactileButton onClick={() => start(m.world)}>
                              {beaten ? "Rematch" : "Fight"}
                            </TactileButton>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
              {view.kind === "loading" && <p className="arena__lede">Getting the questions ready…</p>}
              {view.kind === "error" && (
                <>
                  <p className="arena__lede">{view.message}</p>
                  <TactileButton onClick={() => start(view.world)}>Try again</TactileButton>
                </>
              )}
              {view.kind === "result" && <Result view={view} onAgain={() => start(view.world)} onBack={() => setView({ kind: "mentors" })} />}
            </section>
          </>
        );
      }}
    </PlayShell>
  );
}

function GearRack({ owned, equipped }: { owned: string[]; equipped?: string }) {
  const mine = ARENA_MENTORS.filter((m) => owned.includes(m.gear.id));
  return (
    <section className="arena__gear" aria-labelledby="gear-h">
      <h2 id="gear-h" className="shop__h">
        Your gear
      </h2>
      {mine.length === 0 ? (
        <p className="arena__note">Beat a mentor to win their gear. Wear one piece at a time to earn more $TOPIA from missions.</p>
      ) : (
        <ul>
          {mine.map((m) => (
            <li key={m.gear.id}>
              <span>
                <b>{m.gear.name}</b> {m.gear.what}
              </span>
              <button type="button" className={`arena__equip ${equipped === m.gear.id ? "is-on" : ""}`} aria-pressed={equipped === m.gear.id} onClick={() => progression.equipGear(equipped === m.gear.id ? null : m.gear.id)}>
                {equipped === m.gear.id ? "Wearing" : "Wear"}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const LIMIT = ARENA.secondsPerQuestion * 1000;

function Match({ mentor, questions, seed, onQuit, onDone }: { mentor: ArenaMentor; questions: ChoiceStep[]; seed: string; onQuit: () => void; onDone: (turns: Turn[]) => void }) {
  const who = MENTORS[mentor.world];
  const bot = useMemo(() => {
    const rand = seeded(`${mentor.world}|${seed}|bot`);
    return questions.map(() => botAnswer(mentor.bot, rand));
  }, [mentor, questions, seed]);
  const [i, setI] = useState(0);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [picked, setPicked] = useState<{ choice: string | null; ms: number } | null>(null);
  const [now, setNow] = useState(0);
  const startedAt = useRef(0);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);
  const q = questions[i];
  const reveal = picked !== null;

  // The clock: restarts on each question, stops once you've answered.
  useEffect(() => {
    startedAt.current = performance.now();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNow(0);
  }, [i]);
  useEffect(() => {
    if (reveal) return;
    const id = setInterval(() => setNow(performance.now() - startedAt.current), 100);
    return () => clearInterval(id);
  }, [i, reveal]);

  const elapsed = reveal ? picked.ms : Math.min(now, LIMIT);
  useEffect(() => {
    if (!reveal && now >= LIMIT) setPicked({ choice: null, ms: LIMIT });
  }, [now, reveal]);

  // After the answer: show who was right for a moment, then the next question.
  useEffect(() => {
    if (!picked) return;
    const b = bot[i];
    const turn: Turn = {
      you: { choice: picked.choice, ms: picked.ms, pts: points(picked.choice === q.answer, picked.ms) },
      them: { correct: b.correct, ms: b.ms, pts: points(b.correct, b.ms) },
    };
    const id = setTimeout(() => {
      const next = [...turns, turn];
      if (i + 1 >= questions.length) done.current(next);
      else {
        setTurns(next);
        setPicked(null);
        setI(i + 1);
      }
    }, 1800);
    return () => clearTimeout(id);
  }, [picked, bot, i, q, questions.length, turns]);

  const you = total(turns, "you") + (reveal ? points(picked.choice === q.answer, picked.ms) : 0);
  const them = total(turns, "them") + (reveal ? points(bot[i].correct, bot[i].ms) : 0);
  const botDone = reveal || elapsed >= bot[i].ms;
  const left = Math.max(0, (LIMIT - elapsed) / 1000);

  return (
    <section className="arena-match" aria-label={`Arena match against ${who?.name}`}>
      <header className="arena-match__top">
        <button type="button" className="arena-match__quit" onClick={onQuit}>
          Leave
        </button>
        <span>
          Question {i + 1} of {questions.length}
        </span>
      </header>
      <div className="arena-match__stage">
        <div className="arena-match__side arena-match__side--them">
          {who && <ArtSlot id={botDone ? (reveal ? (bot[i].correct ? who.moods.cheer : who.moods.wrong) : who.moods.think) : who.moods.think} className="arena-match__mentor" alt={who.name} />}
          <div className="arena-match__plate">
            <b>{who?.name}</b>
            <span className="arena-match__score">{them}</span>
            <small>{reveal ? (bot[i].correct ? `Right in ${(bot[i].ms / 1000).toFixed(1)} s` : "Wrong") : botDone ? "Answered" : "Thinking…"}</small>
          </div>
        </div>
        <div className="arena-match__side arena-match__side--you">
          <MyAvatar size={72} className="arena-match__me" />
          <div className="arena-match__plate">
            <b>You</b>
            <span className="arena-match__score">{you}</span>
            <small>{reveal ? (picked.choice === q.answer ? `Right in ${(picked.ms / 1000).toFixed(1)} s` : picked.choice ? "Wrong" : "Out of time") : ""}</small>
          </div>
        </div>
      </div>
      <div className="arena-match__timer" role="timer" aria-label={`${Math.ceil(left)} seconds left`} style={{ ["--left" as string]: String(left / ARENA.secondsPerQuestion) }}>
        <span>{Math.ceil(left)}</span>
      </div>
      <h2 className="arena-match__q">{q.prompt}</h2>
      <div className="arena-match__choices">
        {q.choices.map((c) => {
          const state = !reveal ? "" : c.id === q.answer ? "is-right" : c.id === picked.choice ? "is-wrong" : "is-dim";
          return (
            <button key={c.id} type="button" className={`arena-match__choice ${state}`} disabled={reveal} onClick={() => setPicked({ choice: c.id, ms: Math.round(performance.now() - startedAt.current) })}>
              {c.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function Result({ view, onAgain, onBack }: { view: Extract<View, { kind: "result" }>; onAgain: () => void; onBack: () => void }) {
  const who = MENTORS[view.world];
  const you = total(view.turns, "you");
  const them = total(view.turns, "them");
  const right = view.turns.filter((t, k) => t.you.choice === view.questions[k].answer).length;
  const p = useProgression();
  const equipped = readArena(readTopia(p.topia)).gear;
  return (
    <div className="arena-result">
      <Tape as="h2" tone={view.outcome === "win" ? "gold" : view.outcome === "draw" ? "mint" : "pink"}>
        {view.outcome === "win" ? "You win!" : view.outcome === "draw" ? "Draw!" : `${who?.name ?? "Your mentor"} wins!`}
      </Tape>
      {who && <ArtSlot id={view.outcome === "win" ? who.moods.proud : who.moods.cheer} className="arena-result__mentor" alt={who.name} />}
      <p className="arena-result__score">
        <b>{you}</b> – <b>{them}</b>
      </p>
      <p className="arena__note">
        You got {right} of {view.questions.length} right.
      </p>
      {view.award.topia > 0 && <p className="arena-result__pay">+{view.award.topia} $TOPIA</p>}
      {view.award.gear && (
        <div className="arena-result__gear">
          <b>New gear: {view.award.gear.name}</b>
          <span>
            {view.award.gear.what}. {equipped === view.award.gear.id ? "You're wearing it." : "Wear it from the Arena page."}
          </span>
        </div>
      )}
      {view.award.capped && <p className="arena__note">Today&apos;s {ARENA.rematchPaidPerDay} paid rematch wins are used up. Come back tomorrow.</p>}
      <ol className="arena-result__list">
        {view.turns.map((t, k) => {
          const q = view.questions[k];
          const ok = t.you.choice === q.answer;
          return (
            <li key={q.id} className={ok ? "is-right" : "is-wrong"}>
              <span>{q.prompt}</span>
              <small>
                {ok ? `+${t.you.pts}` : t.you.choice ? "Wrong" : "Out of time"} · answer: {q.choices.find((c) => c.id === q.answer)?.label}
              </small>
            </li>
          );
        })}
      </ol>
      {view.outcome === "win" && <ShareOnX className="results__share" />}
      <div className="results__actions">
        <TactileButton big onClick={onAgain}>
          Rematch
        </TactileButton>
        <TactileButton tone="ghost" onClick={onBack}>
          Other mentors
          <NextArrow />
        </TactileButton>
      </div>
    </div>
  );
}
