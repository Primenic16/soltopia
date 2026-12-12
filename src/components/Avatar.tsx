"use client";
// Flat, minimal avatars drawn in code (no image files), plus the player's own photo.
import { useRef, type ReactNode } from "react";
import { avatar, useAvatar, type AvatarChoice } from "@/lib/avatar";
import { useProgression } from "@/lib/progressionStore";
import { DEFAULT_LOOK, type PlayerLook } from "@/content/playerLook";
import { PlayerFigure } from "./PlayerFigure";

const SKIN = { light: "#F6D2B8", tan: "#DDA57C", brown: "#B07650", dark: "#7A4A2E" };

const eyes = (y = 30, c = "#2B1A3D") => (
  <g fill={c}>
    <circle cx="27.5" cy={y} r="1.6" />
    <circle cx="36.5" cy={y} r="1.6" />
  </g>
);
const smile = <path d="M28.5 35.5q3.5 3 7 0" fill="none" stroke="#2B1A3D" strokeWidth="1.6" strokeLinecap="round" />;
const body = (shirt: string, skin: string) => (
  <>
    <rect x="28.5" y="38" width="7" height="8" rx="2" fill={skin} />
    <path d="M13 64c0-12 8.5-18 19-18s19 6 19 18z" fill={shirt} />
  </>
);
const head = (skin: string) => <circle cx="32" cy="30" r="11" fill={skin} />;

/** id → [background, drawing, name for screen readers] */
export const PRESETS: { bg: string; name: string; art: ReactNode }[] = [
  {
    bg: "#BFE6FF",
    name: "Dodo",
    art: (
      <>
        <ellipse cx="32" cy="46" rx="17" ry="18" fill="#2E9BFF" />
        <circle cx="32" cy="27" r="13" fill="#2E9BFF" />
        <path d="M24 15q4-7 10-3q4-5 7 1" fill="none" stroke="#9945FF" strokeWidth="3" strokeLinecap="round" />
        <path d="M36 30q11 0 11 6q-6 2-11-1z" fill="#FFC94D" />
        <circle cx="27" cy="26" r="4.2" fill="#fff" stroke="#9945FF" strokeWidth="1.8" />
        <circle cx="36" cy="26" r="4.2" fill="#fff" stroke="#9945FF" strokeWidth="1.8" />
        <circle cx="27.5" cy="26.5" r="1.7" fill="#2B1A3D" />
        <circle cx="36.5" cy="26.5" r="1.7" fill="#2B1A3D" />
        <path d="M21 50q11 6 22 0v14H21z" fill="#14F195" />
      </>
    ),
  },
  {
    bg: "#FFD9E1",
    name: "Bun",
    art: (
      <>
        {body("#FF6B8B", SKIN.brown)}
        <circle cx="32" cy="15" r="6" fill="#2B1A3D" />
        {head(SKIN.brown)}
        <path d="M21 29q0-11 11-11t11 11q-5-6-11-6t-11 6z" fill="#2B1A3D" />
        {eyes()}
        {smile}
      </>
    ),
  },
  {
    bg: "#D7F7E8",
    name: "Short hair",
    art: (
      <>
        {body("#14B880", SKIN.light)}
        {head(SKIN.light)}
        <path d="M21 28q-1-11 11-11q10 0 11 9q-6-4-14-2q-4 1-8 4z" fill="#7A4A2E" />
        {eyes()}
        {smile}
      </>
    ),
  },
  {
    bg: "#E9DDFF",
    name: "Long hair",
    art: (
      <>
        <path d="M19 30q0-14 13-14t13 14v18H19z" fill="#2B1A3D" />
        {body("#9945FF", SKIN.tan)}
        {head(SKIN.tan)}
        <path d="M21 28q2-9 11-9t11 9q-8-1-13-6q-3 4-9 6z" fill="#2B1A3D" />
        {eyes()}
        {smile}
      </>
    ),
  },
  {
    bg: "#FFEFC2",
    name: "Beard",
    art: (
      <>
        {body("#00A6DD", SKIN.dark)}
        {head(SKIN.dark)}
        <path d="M21.5 27q0-9 10.5-9t10.5 9q-4-3-10.5-3t-10.5 3z" fill="#1F1229" />
        <path d="M21.5 31q1 10 10.5 10t10.5-10q-2 4-10.5 4t-10.5-4z" fill="#1F1229" />
        {eyes(29, "#1F1229")}
        <path d="M29 34.5q3 2 6 0" fill="none" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" />
      </>
    ),
  },
  {
    bg: "#CFF3FF",
    name: "Puffs",
    art: (
      <>
        {body("#FFC94D", SKIN.dark)}
        <circle cx="20" cy="18" r="6.5" fill="#1F1229" />
        <circle cx="44" cy="18" r="6.5" fill="#1F1229" />
        {head(SKIN.dark)}
        <path d="M21 28q0-10 11-10t11 10q-5-4-11-4t-11 4z" fill="#1F1229" />
        {eyes(30, "#1F1229")}
        <path d="M28.5 35.5q3.5 3 7 0" fill="none" stroke="#1F1229" strokeWidth="1.6" strokeLinecap="round" />
      </>
    ),
  },
  {
    bg: "#FFE0CC",
    name: "Cap",
    art: (
      <>
        {body("#2B1A3D", SKIN.tan)}
        {head(SKIN.tan)}
        <path d="M20.5 26q0-10 11.5-10t11.5 10z" fill="#FF6B8B" />
        <path d="M30 25.5h19q0 3-4 3H30z" fill="#E0506F" />
        {eyes(30.5)}
        {smile}
      </>
    ),
  },
  {
    bg: "#DDF5D0",
    name: "Headscarf",
    art: (
      <>
        <path d="M18 31q0-15 14-15t14 15q0 12-6 17H24q-6-5-6-17z" fill="#14B880" />
        {body("#14B880", SKIN.light)}
        <circle cx="32" cy="31" r="9.5" fill={SKIN.light} />
        {eyes(30.5)}
        <path d="M29 35q3 2.5 6 0" fill="none" stroke="#2B1A3D" strokeWidth="1.6" strokeLinecap="round" />
      </>
    ),
  },
];

export function AvatarFace({ choice, size = 40, className }: { choice: AvatarChoice; size?: number; className?: string }) {
  if (choice.kind === "photo") {
    return <img src={choice.data} alt="Your picture" width={size} height={size} className={`avatar ${className ?? ""}`} />;
  }
  const p = PRESETS[choice.id] ?? PRESETS[0];
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={`avatar ${className ?? ""}`} role="img" aria-label={`${p.name} avatar`}>
      <defs>
        <clipPath id="avatar-clip">
          <circle cx="32" cy="32" r="32" />
        </clipPath>
      </defs>
      <g clipPath="url(#avatar-clip)">
        <rect width="64" height="64" fill={p.bg} />
        {p.art}
      </g>
    </svg>
  );
}

/** The player's current avatar. */
export function MyAvatar(props: { size?: number; className?: string }) {
  const choice = useAvatar();
  const p = useProgression();
  // Your own photo wins; otherwise the character you built in the creator (owner, 2026-12-11).
  if (choice.kind === "photo") return <AvatarFace choice={choice} {...props} />;
  const look = p.profile.look ?? DEFAULT_LOOK[p.profile.gender === "male" ? "male" : "female"];
  return <PlayerFace look={look} {...props} />;
}

/** Head-and-shoulders of the player's built character, in a circle. */
export function PlayerFace({ look, size = 40, className }: { look: PlayerLook; size?: number; className?: string }) {
  return (
    <span className={`avatar player-face ${className ?? ""}`} style={{ width: size, height: size }} role="img" aria-label="Your character">
      <PlayerFigure look={look} className="player-face__fig" />
    </span>
  );
}

/** Pick one of ours, or upload your own picture. */
export function AvatarPicker({ onDone }: { onDone: () => void }) {
  const cur = useAvatar();
  const file = useRef<HTMLInputElement>(null);
  return (
    <div className="avatar-picker">
      <h2>Your picture</h2>
      <p>Pick one of ours, or use your own. Your photo stays on this device.</p>
      <div className="avatar-picker__grid">
        {PRESETS.map((p, i) => (
          <button
            key={p.name}
            type="button"
            className={cur.kind === "preset" && cur.id === i ? "is-on" : ""}
            onClick={() => avatar.pick(i)}
            aria-label={p.name}
            aria-pressed={cur.kind === "preset" && cur.id === i}
          >
            <AvatarFace choice={{ kind: "preset", id: i }} size={56} />
          </button>
        ))}
      </div>
      <input
        ref={file}
        type="file"
        accept="image/*"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (f) await avatar.upload(f);
          e.target.value = "";
        }}
      />
      <div className="avatar-picker__row">
        <button type="button" className="btn btn--ghost" onClick={() => file.current?.click()}>
          {cur.kind === "photo" ? <AvatarFace choice={cur} size={28} /> : null}
          Upload my picture
        </button>
        <button type="button" className="btn btn--primary" onClick={onDone}>
          Done
        </button>
      </div>
    </div>
  );
}
