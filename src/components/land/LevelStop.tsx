import type { StepKind } from "@/data/curriculum";
import type { StopState } from "../island/CandleStop";

// Game-map level button: a yellow dome on a white base, numbered, with stars under it once done.
// Locked levels are grey. Challenges and live steps are a little bigger.
export function LevelStop({
  num, state, kind, label, onTap, x, y,
}: {
  num: number;
  state: StopState;
  kind: StepKind;
  label: string;
  onTap: () => void;
  x: string;
  y: number;
}) {
  return (
    <button
      type="button"
      onClick={onTap}
      aria-label={`${label}${state === "locked" ? " (locked)" : state === "done" ? " (done)" : ". Start"}`}
      className={`lvl lvl--${state} lvl--${kind}`}
      style={{ left: x, top: y }}
    >
      {state === "current" && <span className="lvl__glow" aria-hidden />}
      <span className="lvl__base" aria-hidden>
        <span className="lvl__dome">
          {kind === "live" ? <Bolt /> : kind === "challenge" ? <Cup /> : <b>{num}</b>}
        </span>
      </span>
      {state === "done" && (
        <span className="lvl__stars" aria-hidden>
          <Star /><Star up /><Star />
        </span>
      )}
    </button>
  );
}

const Star = ({ up }: { up?: boolean }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" style={up ? { marginTop: -6 } : undefined}>
    <path d="M12 2.5l2.8 5.8 6.3.9-4.6 4.4 1.1 6.2L12 16.9l-5.6 2.9 1.1-6.2L2.9 9.2l6.3-.9z" fill="#FFCF3A" stroke="#B87A10" strokeWidth="1.6" strokeLinejoin="round" />
  </svg>
);
const Bolt = () => (
  <svg viewBox="0 0 24 24" width="24" height="24"><path d="M13.5 2.5L5 13.5h6l-1.5 8 8.5-11h-6z" fill="#fff" stroke="#8A5300" strokeWidth="1.8" strokeLinejoin="round" /></svg>
);
const Cup = () => (
  <svg viewBox="0 0 24 24" width="24" height="24"><path d="M7 4h10v5a5 5 0 01-10 0zM7 6H4.5a3 3 0 003 4M17 6h2.5a3 3 0 01-3 4M12 14v3M8.5 20h7l-1-3h-5z" fill="#fff" stroke="#8A5300" strokeWidth="1.8" strokeLinejoin="round" /></svg>
);
