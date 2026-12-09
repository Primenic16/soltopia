// Pure lesson engine: a queue of steps, answers, feedback and scoring.
// No React, no storage, so it is easy to test and to reuse for every mission.
import { isQuestion, type QuestionStep, type Step } from "./types.ts";

export type Answer = string | number;

export type Attempt = { stepId: string; given: Answer; correct: boolean; firstTry: boolean };

export type LessonState = {
  /** Steps still to show, in order. Missed questions are re-queued once at the end. */
  queue: Step[];
  /** Index into queue of the step on screen. */
  pos: number;
  /** Feedback for the step on screen, after the player answered it. */
  feedback: null | { correct: boolean; explain: string; given: Answer };
  attempts: Attempt[];
  /** Question ids already re-queued, so each is repeated at most once. */
  requeued: string[];
  /** Missed questions come back once at the end (lessons). Off for timed/competitive runs. */
  retry: boolean;
};

export function start(steps: Step[], opts: { retry?: boolean } = {}): LessonState {
  if (steps.length === 0) throw new Error("A lesson needs at least one step");
  return { queue: [...steps], pos: 0, feedback: null, attempts: [], requeued: [], retry: opts.retry ?? true };
}

export const current = (s: LessonState): Step | undefined => s.queue[s.pos];
export const finished = (s: LessonState) => s.pos >= s.queue.length;

/** The answer string for match and order: item indices in the right order. */
export const inOrder = (n: number) => Array.from({ length: n }, (_, i) => i).join(",");

export function isCorrect(step: QuestionStep, given: Answer): boolean {
  switch (step.kind) {
    case "chart-pick":
    case "bar-pick":
      return Number(given) === step.answer;
    case "match":
      // given: for each left item (in order), the index of the right item it was paired with
      return String(given) === inOrder(step.pairs.length);
    case "order":
      // given: original item indices in the order the player tapped them
      return String(given) === inOrder(step.items.length);
    case "fill":
      return String(given) === JSON.stringify(step.answer);
    case "choice":
      return String(given) === step.answer;
  }
}

/** Answer the question on screen. Returns the new state with feedback filled in. */
export function answer(s: LessonState, given: Answer): LessonState {
  const step = current(s);
  if (!step || !isQuestion(step)) throw new Error("No question on screen");
  if (s.feedback) return s; // already answered; ignore double taps
  const correct = isCorrect(step, given);
  const firstTry = !s.attempts.some((a) => a.stepId === step.id);
  const attempts = [...s.attempts, { stepId: step.id, given, correct, firstTry }];

  let queue = s.queue;
  let requeued = s.requeued;
  if (!correct && s.retry && !s.requeued.includes(step.id)) {
    queue = [...s.queue, step];
    requeued = [...s.requeued, step.id];
  }
  return { ...s, queue, requeued, attempts, feedback: { correct, explain: step.explain, given } };
}

/** Move past the step on screen (a card, or a question after its feedback). */
export function next(s: LessonState): LessonState {
  const step = current(s);
  if (!step) return s;
  if (isQuestion(step) && !s.feedback) throw new Error("Answer the question first");
  if (step.kind === "live") throw new Error("Load the live challenge first");
  return { ...s, pos: s.pos + 1, feedback: null };
}

/** Swap the live placeholder on screen for the questions fetched from real data. */
export function expandLive(s: LessonState, steps: QuestionStep[]): LessonState {
  const step = current(s);
  if (!step || step.kind !== "live") throw new Error("No live step on screen");
  if (steps.length === 0) throw new Error("Live challenge returned no questions");
  const queue = [...s.queue.slice(0, s.pos), ...steps, ...s.queue.slice(s.pos + 1)];
  return { ...s, queue };
}

export type Score = {
  /** Questions answered right on the first try */
  correct: number;
  /** Distinct questions asked */
  total: number;
  /** 0..1 */
  ratio: number;
  /** 1..3 */
  stars: 1 | 2 | 3;
  /** All real-data (conquer) questions right on the first try */
  conquered: boolean;
  /** First-try result per question, in the order asked */
  firstTries: { id: string; correct: boolean }[];
};

export function score(s: LessonState): Score {
  const first = s.attempts.filter((a) => a.firstTry);
  const total = first.length;
  const correct = first.filter((a) => a.correct).length;
  const ratio = total === 0 ? 1 : correct / total;
  const stars = ratio >= 0.9 ? 3 : ratio >= 0.7 ? 2 : 1;
  const conquerIds = new Set(s.queue.filter((q) => q.phase === "conquer" && q.kind !== "card").map((q) => q.id));
  const conquerFirst = first.filter((a) => conquerIds.has(a.stepId));
  const conquered = conquerFirst.length > 0 && conquerFirst.every((a) => a.correct);
  return { correct, total, ratio, stars, conquered, firstTries: first.map((a) => ({ id: a.stepId, correct: a.correct })) };
}

/** 0..1 progress through the queue, for the progress bar. */
export const progressRatio = (s: LessonState) => Math.min(1, (s.pos + (s.feedback ? 1 : 0)) / s.queue.length);
