"use client";
// Daily Quest (owner, 2026-12-11): 8–10 random questions a day, mixed from every mission the
// player has cleared. Built on the server from today's date and the cleared list.
import { TopiaLine } from "./TopiaLine";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { QuestionStep } from "@/lib/lesson/types";
import type { Score } from "@/lib/lesson/engine";
import type { CampaignIndex } from "@/lib/campaign/types";
import { effectiveRoast } from "@/lib/progression";
import { localDay, progression, useProgression } from "@/lib/progressionStore";
import { ArtSlot, TactileButton } from "@/components/ui";
import { Highlight, Icon, StatTile } from "@/components/ui/kit";
import { Hud, PlayShell } from "./PlayShell";
import { celebrate } from "./MomentCard";
import { MissionPlayer } from "./MissionPlayer";
import { api } from "@/lib/api";

type Quest = { day: string; steps: QuestionStep[]; from: string[]; worlds: string[] };
type Load = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; data: Quest };
type View = { kind: "lobby" } | { kind: "playing"; run: number } | { kind: "results"; score: Score; award: { counted: boolean; xp: number; lines: { label: string; xp: number }[]; topia: import("@/lib/topia").TopiaGain } };

export function QuestScreen({ campaign }: { campaign: CampaignIndex }) {
  const prog = useProgression();
  const cleared = Object.keys(prog.missions).sort();
  const key = cleared.join(",");
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [view, setView] = useState<View>({ kind: "lobby" });

  const fetchQuest = useCallback(async () => {
    setLoad({ status: "loading" });
    try {
      const res = await fetch(api("/api/quest"), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ day: localDay(), cleared: key ? key.split(",") : [] }) });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.error ?? "The quest didn't load");
      setLoad({ status: "ready", data: body as Quest });
    } catch (e) {
      setLoad({ status: "error", message: e instanceof Error ? e.message : "The quest didn't load" });
    }
  }, [key]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchQuest();
  }, [fetchQuest]);

  const worldTitle = (id: string) => campaign.worlds.find((w) => w.id === id);
  const playing = view.kind === "playing";
  return (
    <PlayShell tone="twilight" tab={playing ? undefined : "home"}>
      {(p) => {
        if (playing && load.status === "ready") {
          const d = load.data;
          return (
            <MissionPlayer
              key={view.run}
              retry={false}
              exitLabel="Leave the Daily Quest"
              mission={{ id: `quest-${d.day}`, world: "quest", kind: "story", title: "Daily Quest", goal: "", steps: d.steps }}
              roast={effectiveRoast(p.profile)}
              onExit={() => setView({ kind: "lobby" })}
              onDone={(score) => {
                const before = progression.get();
                setView({ kind: "results", score, award: progression.quest(score.correct, score.total) });
                celebrate(before, campaign);
              }}
            />
          );
        }
        const header = <Hud p={p} campaign={campaign} />;
        const done = p.quests?.[localDay()];
        return (
          <>
            {header}
            <section className="quest">
              <p className="territory__eyebrow">Daily Quest</p>
              {view.kind === "results" ? (
                <>
                  <h1 className="territory__title">
                    {view.score.correct} of {view.score.total} <Highlight>right</Highlight>
                  </h1>
                  <div className="quest__stats">
                    <StatTile icon={Icon.target} tone="mint" label="Right" value={view.score.correct} sub={`of ${view.score.total}`} />
                    <StatTile icon={Icon.bolt} tone="lilac" label="XP earned" value={`+${view.award.xp}`} unit="XP" sub={view.award.counted ? "today's quest" : "practice run"} />
                  </div>
                  <TopiaLine gain={view.award.topia} />
                  <p className="quest__note">{view.award.counted ? "Come back tomorrow for a new mix." : "You already did today's quest, so this run was practice."}</p>
                  <Link className="ui-btn ui-btn--mint quest__cta" href="/play">Back home</Link>
                </>
              ) : load.status === "loading" ? (
                <h1 className="territory__title" aria-busy="true">Mixing today&apos;s questions…</h1>
              ) : load.status === "error" ? (
                <div className="live-error" role="alert">
                  <p>{load.message}</p>
                  <TactileButton onClick={fetchQuest}>Try again</TactileButton>
                </div>
              ) : load.data.steps.length === 0 ? (
                <>
                  <h1 className="territory__title">Clear your first mission</h1>
                  <p className="quest__note">The Daily Quest mixes questions from everything you&apos;ve learned. Finish Mission 1.1 and it unlocks.</p>
                  <Link className="ui-btn ui-btn--mint quest__cta" href="/play">Start learning</Link>
                </>
              ) : (
                <>
                  <h1 className="territory__title">
                    {load.data.steps.length} questions, <Highlight>all mixed</Highlight>
                  </h1>
                  <div className="quest__hero">
                    <ArtSlot id="sollie.hint" className="quest__sollie" decorative />
                    <p className="quest__bubble">Today I mixed questions from {load.data.from.length} mission{load.data.from.length === 1 ? "" : "s"} you&apos;ve cleared. No peeking at your notes!</p>
                  </div>
                  <ul className="quest__worlds" aria-label="Worlds in today's mix">
                    {load.data.worlds.map((w) => {
                      const wd = worldTitle(w);
                      return wd ? <li key={w}>World {wd.num} · {wd.title}</li> : null;
                    })}
                  </ul>
                  <TactileButton big tone="mint" onClick={() => setView({ kind: "playing", run: Date.now() })}>
                    {done ? "Practise again" : "Start today's quest"}
                  </TactileButton>
                  {done && <p className="quest__note">Done today: {done.correct} of {done.total} right. A new mix comes tomorrow.</p>}
                </>
              )}
            </section>
          </>
        );
      }}
    </PlayShell>
  );
}
