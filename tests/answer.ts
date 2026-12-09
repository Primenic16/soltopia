// One readable answer per question, whatever its kind, for tests.
import type { QuestionStep } from "../src/lib/lesson/types.ts";

export function key(q: QuestionStep | undefined): string | number | undefined {
  if (!q) return undefined;
  switch (q.kind) {
    case "choice":
    case "chart-pick":
      return q.answer;
    case "bar-pick":
      return q.bars[q.answer].label;
    case "fill":
      return q.answer.join("/");
    case "order":
      return q.items.join(">");
    case "match":
      return q.pairs.map((p) => `${p.left}=${p.right}`).join("|");
  }
}

/** The question puts its numbers on screen: a table, a chart or tappable bars. */
export const showsData = (q: QuestionStep) => q.kind === "chart-pick" || q.kind === "bar-pick" || Boolean(q.table || q.visual || (q.kind === "choice" && q.chart));
