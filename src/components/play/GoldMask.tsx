// The story's clue marker (docs/STORY.md, "Sollie, the detective dodo"): the small gold mask the raiders leave on every
// door. An original shape drawn in code: a half-face mask with two eye holes and a leaf swirl. No real symbol or logo.
// `found={false}` draws it as a faint outline (a clue not found yet).
export function GoldMask({ size = 28, found = true, className }: { size?: number; found?: boolean; className?: string }) {
  const id = `gm-${found ? "on" : "off"}`;
  return (
    <svg className={`goldmask${found ? "" : " is-missing"}${className ? ` ${className}` : ""}`} width={size} height={size * 0.62} viewBox="0 0 64 40" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={found ? "#ffe9a3" : "#d9d3ea"} />
          <stop offset="0.5" stopColor={found ? "#f2c14e" : "#c4bcdb"} />
          <stop offset="1" stopColor={found ? "#c98a12" : "#a9a1c4"} />
        </linearGradient>
      </defs>
      {/* The mask: wide across the eyes, dipping to a soft point over the nose. */}
      <path
        d="M4 10 C 12 2, 24 4, 32 9 C 40 4, 52 2, 60 10 C 62 22, 54 32, 44 31 C 38 30, 35 26, 32 22 C 29 26, 26 30, 20 31 C 10 32, 2 22, 4 10 Z"
        fill={found ? `url(#${id})` : "none"}
        stroke={found ? "#8a5a00" : "#a9a1c4"}
        strokeWidth="1.6"
        strokeDasharray={found ? undefined : "3 3"}
      />
      {/* Eye holes. */}
      <path d="M12 15 C 16 11, 23 12, 26 16 C 22 20, 15 20, 12 15 Z" fill={found ? "#2a1a55" : "none"} stroke={found ? "none" : "#a9a1c4"} strokeWidth="1.2" />
      <path d="M52 15 C 48 11, 41 12, 38 16 C 42 20, 49 20, 52 15 Z" fill={found ? "#2a1a55" : "none"} stroke={found ? "none" : "#a9a1c4"} strokeWidth="1.2" />
      {/* A small leaf swirl on the brow. */}
      {found && <path d="M27 6 C 30 3, 34 3, 37 6 C 34 7, 30 7, 27 6 Z" fill="#fff4c7" opacity="0.85" />}
    </svg>
  );
}
