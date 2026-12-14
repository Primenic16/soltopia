import type { LandId, StepKind } from "@/data/curriculum";

export type StopState = "done" | "current" | "locked";

// Body/wick sizes vary a little per stop so the path reads like a rising chart.
const shape = (i: number) => {
  const k = Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1);
  return { body: 30 + Math.round(k * 12), wickTop: 5 + Math.round(k * 7), wickBottom: 4 + Math.round((1 - k) * 6) };
};

export function CandleStop({
  index, state, kind, land, label, onTap, x, y,
}: {
  index: number;
  state: StopState;
  kind: StepKind;
  land: LandId;
  label: string;
  onTap: () => void;
  x: number | string;
  y: number | string;
}) {
  const big = kind !== "lesson";
  const { body, wickTop, wickBottom } = shape(index);
  const b = big ? body + 10 : body;
  return (
    <button
      type="button"
      onClick={onTap}
      aria-label={`${label}${state === "locked" ? " (locked)" : state === "done" ? " (done)" : ". Start"}`}
      className={`candle candle--${state} candle--${kind} platform--${land}`}
      style={{ left: x, top: y, ["--body" as string]: `${b}px` }}
    >
      <span className="candle__platform" aria-hidden />
      {state === "current" && <span className="candle__ring" aria-hidden />}
      <span className="candle__wick" style={{ height: b + wickTop + wickBottom, top: `calc(50% - ${b / 2 + wickTop}px)` }} aria-hidden />
      <span className="candle__body" aria-hidden>
        <span className="candle__icon">
          {state === "done" ? <Check /> : state === "locked" ? <Lock /> : kind === "live" ? <Bolt /> : <Star />}
        </span>
      </span>
    </button>
  );
}

const Check = () => (
  <svg viewBox="0 0 24 24" width="18" height="18"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#2B1A3D" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
const Lock = () => (
  <svg viewBox="0 0 24 24" width="14" height="14"><rect x="5" y="10.5" width="14" height="10" rx="3" fill="#fff" stroke="#2B1A3D" strokeWidth="2.4" /><path d="M8.5 10.5V8a3.5 3.5 0 017 0v2.5" fill="none" stroke="#2B1A3D" strokeWidth="2.4" /></svg>
);
const Star = () => (
  <svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.8z" fill="#FFC94D" stroke="#2B1A3D" strokeWidth="2" strokeLinejoin="round" /></svg>
);
const Bolt = () => (
  <svg viewBox="0 0 24 24" width="20" height="20"><path d="M13.5 2.5L5 13.5h6l-1.5 8 8.5-11h-6z" fill="#FFC94D" stroke="#2B1A3D" strokeWidth="2" strokeLinejoin="round" /></svg>
);
