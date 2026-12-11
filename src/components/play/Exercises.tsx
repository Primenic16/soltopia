"use client";
// Tap-based exercises: match pairs, put in order, fill the blanks.
// Each one builds an answer string the engine checks (see engine.isCorrect).
import { useMemo, useState } from "react";
import type { FillStep, MatchStep, OrderStep } from "@/lib/lesson/types";
import { inOrder } from "@/lib/lesson/engine";
import { TactileButton } from "@/components/ui";
import { NextArrow } from "@/components/ui/kit";

/** Same order every time for one step, and never already solved. */
export function stableShuffle(n: number, seed: string): number[] {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const idx = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 13), 1103515245) >>> 0;
    const j = h % (i + 1);
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  if (n > 1 && idx.every((v, i) => v === i)) idx.push(idx.shift()!);
  return idx;
}

type Answered = { given: string | number; correct: boolean } | null;

const PAIR_COLORS = ["pair-a", "pair-b", "pair-c", "pair-d", "pair-e"];

export function MatchView({ step, answered, onAnswer }: { step: MatchStep; answered: Answered; onAnswer: (g: string) => void }) {
  const order = useMemo(() => stableShuffle(step.pairs.length, step.id), [step]);
  const [sel, setSel] = useState<number | null>(null);
  const [link, setLink] = useState<(number | null)[]>(() => step.pairs.map(() => null));
  const done = link.every((v) => v !== null);
  const pairOfRight = (r: number) => link.indexOf(r);
  // After answering, show the right pairs.
  const shown = answered ? step.pairs.map((_, i) => i) : link;

  const tapLeft = (i: number) => {
    if (answered) return;
    if (link[i] !== null) {
      setLink((l) => l.map((v, k) => (k === i ? null : v)));
      setSel(i);
      return;
    }
    setSel(i === sel ? null : i);
  };
  const tapRight = (r: number) => {
    if (answered || sel === null) return;
    setLink((l) => l.map((v, k) => (k === sel ? r : v === r ? null : v)));
    setSel(null);
  };

  return (
    <div className="match">
      <p className="question__hint">{answered ? "The right pairs:" : "Tap one on the left, then its partner on the right."}</p>
      <div className="match__cols" style={{ "--rows": step.pairs.length } as React.CSSProperties}>
        <ul>
          {step.pairs.map((p, i) => {
            const r = shown[i];
            return (
              <li key={i}>
                <button type="button" className={`tile ${sel === i ? "is-selected" : ""} ${r !== null && r !== undefined ? PAIR_COLORS[i] : ""}`} onClick={() => tapLeft(i)} disabled={Boolean(answered)}>
                  {p.left}
                </button>
              </li>
            );
          })}
        </ul>
        <ul>
          {order.map((r) => {
            const owner = answered ? r : pairOfRight(r);
            return (
              <li key={r}>
                <button type="button" className={`tile ${owner >= 0 ? PAIR_COLORS[owner] : ""}`} onClick={() => tapRight(r)} disabled={Boolean(answered)}>
                  {step.pairs[r].right}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      {!answered && (
        <TactileButton big data-sfx="none" disabled={!done} onClick={() => onAnswer(link.join(","))}>
          Check
          <NextArrow />
        </TactileButton>
      )}
    </div>
  );
}

export function OrderView({ step, answered, onAnswer }: { step: OrderStep; answered: Answered; onAnswer: (g: string) => void }) {
  const pool = useMemo(() => stableShuffle(step.items.length, step.id), [step]);
  const [picked, setPicked] = useState<number[]>([]);
  const seq = answered ? step.items.map((_, i) => i) : picked;
  const done = picked.length === step.items.length;
  return (
    <div className="order">
      <ol className="order__slots">
        {step.items.map((_, k) => {
          const i = seq[k];
          return (
            <li key={k} className={i === undefined ? "is-empty" : ""}>
              <span className="order__n">{k + 1}</span>
              {i !== undefined ? (
                <button type="button" className="tile is-placed" disabled={Boolean(answered)} onClick={() => setPicked((p) => p.slice(0, k))}>
                  {step.items[i]}
                </button>
              ) : (
                <span className="order__blank">{k === 0 && step.ends ? step.ends[0] : k === step.items.length - 1 && step.ends ? step.ends[1] : ""}</span>
              )}
            </li>
          );
        })}
      </ol>
      {!answered && (
        <>
          <div className="chips">
            {pool.map((i) => (
              <button key={i} type="button" className="chip" disabled={picked.includes(i)} onClick={() => setPicked((p) => [...p, i])}>
                {step.items[i]}
              </button>
            ))}
          </div>
          <TactileButton big data-sfx="none" disabled={!done} onClick={() => onAnswer(picked.join(","))}>
            Check
            <NextArrow />
          </TactileButton>
        </>
      )}
      {answered && !answered.correct && <p className="question__hint">Your order: {String(answered.given).split(",").map((i) => step.items[Number(i)]).join(" → ")}</p>}
    </div>
  );
}

export function FillView({ step, answered, onAnswer }: { step: FillStep; answered: Answered; onAnswer: (g: string) => void }) {
  const parts = step.text.split("___");
  const [fill, setFill] = useState<(string | null)[]>(() => step.answer.map(() => null));
  const shown = answered ? step.answer : fill;
  const done = fill.every((f) => f !== null);
  const tapOption = (o: string) => {
    const k = fill.indexOf(null);
    if (k >= 0) setFill((f) => f.map((v, i) => (i === k ? o : v)));
  };
  return (
    <div className="fill">
      <p className="fill__text">
        {parts.map((t, i) => (
          <span key={i}>
            {t}
            {i < parts.length - 1 && (
              <button type="button" className={`fill__blank ${shown[i] ? "is-filled" : ""} ${answered ? (answered.correct ? "is-right" : "is-fixed") : ""}`} disabled={Boolean(answered)} onClick={() => setFill((f) => f.map((v, k) => (k === i ? null : v)))}>
                {shown[i] ?? " "}
              </button>
            )}
          </span>
        ))}
      </p>
      {!answered && (
        <>
          <div className="chips">
            {step.options.map((o) => (
              <button key={o} type="button" className="chip" disabled={fill.includes(o)} onClick={() => tapOption(o)}>
                {o}
              </button>
            ))}
          </div>
          <TactileButton big data-sfx="none" disabled={!done} onClick={() => onAnswer(JSON.stringify(fill))}>
            Check
            <NextArrow />
          </TactileButton>
        </>
      )}
    </div>
  );
}

export { inOrder };
