import type { Unit } from "@/data/curriculum";

export type StopState = "done" | "current" | "locked";

// Body/wick sizes vary a little per stop so the path reads like a rising chart.
const shape = (i: number) => {
  const r = (Math.sin(i * 12.9898) * 43758.5453) % 1;
  const k = Math.abs(r);
  return { body: 40 + Math.round(k * 16), wickTop: 6 + Math.round(k * 9), wickBottom: 5 + Math.round((1 - k) * 8) };
};

export function CandleStop({
  unit, index, state, doneSteps, onTap, x, y,
}: {
  unit: Unit;
  index: number;
  state: StopState;
  doneSteps: number;
  onTap: () => void;
  x: number; // % of map width
  y: number; // % of map height
}) {
  const { body, wickTop, wickBottom } = shape(index);
  const total = unit.steps.length;
  const fill = state === "done" ? 1 : doneSteps / total;
  const label =
    state === "locked"
      ? `${unit.title} (locked)`
      : state === "done"
        ? `${unit.title} (done)`
        : `${unit.title}, ${doneSteps} of ${total} done. Start`;
  return (
    <button
      type="button"
      onClick={onTap}
      aria-label={label}
      title={unit.title}
      className={`candle candle--${state} ${unit.live ? "candle--live" : ""}`}
      style={{ left: `${x}%`, top: `${y}%`, ["--body" as string]: `${body}px`, ["--fill" as string]: fill }}
    >
      {state === "current" && <span className="candle__ring" aria-hidden />}
      <span className="candle__wick" style={{ height: body + wickTop + wickBottom, top: -wickTop }} aria-hidden />
      <span className="candle__body" aria-hidden>
        <span className="candle__fill" />
        <span className="candle__icon">
          {state === "done" ? <Check /> : state === "locked" ? <Lock /> : unit.live ? <Bolt /> : <Star />}
        </span>
      </span>
    </button>
  );
}

const Check = () => (
  <svg viewBox="0 0 24 24" width="20" height="20"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#2B1A3D" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
const Lock = () => (
  <svg viewBox="0 0 24 24" width="16" height="16"><rect x="5" y="10.5" width="14" height="10" rx="3" fill="#fff" stroke="#2B1A3D" strokeWidth="2.4" /><path d="M8.5 10.5V8a3.5 3.5 0 017 0v2.5" fill="none" stroke="#2B1A3D" strokeWidth="2.4" /></svg>
);
const Star = () => (
  <svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.8z" fill="#FFC94D" stroke="#2B1A3D" strokeWidth="2" strokeLinejoin="round" /></svg>
);
const Bolt = () => (
  <svg viewBox="0 0 24 24" width="22" height="22"><path d="M13.5 2.5L5 13.5h6l-1.5 8 8.5-11h-6z" fill="#FFC94D" stroke="#2B1A3D" strokeWidth="2" strokeLinejoin="round" /></svg>
);
