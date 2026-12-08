"use client";
// Placeholder lesson player. Real lessons (cards, questions, chart task) come next.
import { useState } from "react";
import { ALL_UNITS, landOf, LIVE_HOST } from "@/data/curriculum";
import { CAST, castImg, reactionImg } from "@/data/cast";
import { progress as store, type Progress, unitComplete } from "@/lib/progress";
import { Speaker } from "./Sheet";

export function LessonScreen({ unitIndex, progress, onClose }: { unitIndex: number; progress: Progress; onClose: () => void }) {
  const unit = ALL_UNITS[unitIndex];
  const land = landOf(unit);
  const teacher = unit.live ? LIVE_HOST[unit.title] ?? land.teacher : land.teacher;
  const review = unitComplete(progress, unit);
  const next = unit.steps.find((s) => !progress.done.includes(s.id)) ?? unit.steps[0];
  const [reward, setReward] = useState<null | { unitDone: boolean }>(null);

  const finish = () => {
    store.finish(next.id);
    const after = unit.steps.every((s) => s.id === next.id || progress.done.includes(s.id));
    setReward({ unitDone: after && !review });
  };

  const what =
    next.kind === "challenge"
      ? "Chart Challenge: a real past chart, coin and date hidden. You draw, then see the pro lines."
      : next.kind === "live"
        ? `${unit.title} runs on live CoinGecko data. It opens soon.`
        : `${next.title} of ${unit.steps.filter((s) => s.kind === "lesson").length}: short cards, then quick questions.`;

  return (
    <div className="lesson" role="dialog" aria-modal="true" aria-label={`${unit.title} lesson`}>
      <header className="lesson__top">
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Back to the island">
          <svg viewBox="0 0 24 24" width="22" height="22"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
        </button>
        <ol className="lesson__steps" aria-label="Steps in this unit">
          {unit.steps.map((s) => {
            const done = progress.done.includes(s.id);
            return (
              <li key={s.id} className={`${done ? "is-done" : ""} ${s.id === next.id && !reward ? "is-now" : ""} ${s.kind === "challenge" ? "is-challenge" : ""}`} title={s.title} />
            );
          })}
        </ol>
      </header>

      {!reward ? (
        <div className="lesson__body">
          <p className="lesson__eyebrow">
            {land.place} · Land {land.num}
          </p>
          <h1 className="lesson__title">{unit.title}</h1>
          <Speaker img={castImg(teacher)} name={CAST[teacher].name}>
            {review ? "You finished this one. Want to practise it again?" : what}
          </Speaker>
          <div className="lesson__card">
            <b>Lesson content is coming next.</b>
            <span>For now, tap the button to finish this step and watch Sollie climb.</span>
          </div>
          <button type="button" className="btn btn--primary btn--big" onClick={finish} autoFocus>
            {review ? "Practise again" : next.kind === "challenge" ? "Finish challenge" : "Finish lesson"}
          </button>
        </div>
      ) : (
        <div className="lesson__body lesson__body--reward">
          <img src={reactionImg("sollie", reward.unitDone ? "levelup" : "correct")} alt="Sollie cheering" className="lesson__reward-img" />
          <h1 className="lesson__title">{reward.unitDone ? "Unit done!" : "Nice one!"}</h1>
          <p className="lesson__xp">+10 XP</p>
          {reward.unitDone && <p className="lesson__note">Sollie climbs to the next stop.</p>}
          <button type="button" className="btn btn--primary btn--big" onClick={onClose} autoFocus>
            Continue
          </button>
        </div>
      )}
    </div>
  );
}
