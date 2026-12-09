"use client";
// Reusable UI primitives for the redesign. Visual tokens live in src/app/play/play.css
// (prefixed .ui-), so ChatGPT's approved design can restyle them in one place.
import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { asset } from "@/content/assets";
import { isMuted, onMuteChange, setMuted } from "@/lib/sound";

type Tone = "primary" | "mint" | "ghost" | "danger";

/** Chunky, pressable button with a raised edge (Duolingo-style tactile feel). */
export function TactileButton({ tone = "primary", big, className = "", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: Tone; big?: boolean }) {
  return <button type="button" {...rest} className={`ui-btn ui-btn--${tone} ${big ? "ui-btn--big" : ""} ${className}`} />;
}

/** Sound on/off. The choice is saved on this device. */
export function SoundToggle({ className = "", withLabel }: { className?: string; withLabel?: boolean }) {
  const [muted, set] = useState(false);
  useEffect(() => {
    set(isMuted());
    return onMuteChange(() => set(isMuted()));
  }, []);
  return (
    <button
      type="button"
      className={`ui-btn ui-btn--ghost sound-toggle ${className}`}
      aria-pressed={!muted}
      aria-label={muted ? "Sound is off. Turn sound on" : "Sound is on. Turn sound off"}
      data-sfx={muted ? "none" : "tap"}
      onClick={() => setMuted(!muted)}
    >
      <span aria-hidden="true">{muted ? "🔇" : "🔊"}</span>
      {withLabel && <span>{muted ? "Sound off" : "Sound on"}</span>}
    </button>
  );
}

export function ProgressBar({ value, label }: { value: number; label: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <div className="ui-progress" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
      <div className="ui-progress__fill" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function StatPill({ icon, value, label }: { icon: string; value: ReactNode; label: string }) {
  return (
    <span className="ui-pill" aria-label={label} title={label}>
      <ArtSlot id={icon} className="ui-pill__icon" decorative />
      <b>{value}</b>
    </span>
  );
}

/**
 * Shows approved art for a slot, or a labelled placeholder with the same shape.
 * Placeholders are deliberate: they mark where the upcoming artwork goes.
 */
/** A yellow "tape" banner with burst lines for big moments (Correct!, Mission cleared!). */
export function Tape({ children, tone = "gold", as: Tag = "p" }: { children: ReactNode; tone?: "gold" | "mint" | "pink"; as?: "p" | "h1" | "h2" }) {
  return (
    <Tag className={`tape tape--${tone}`}>
      <span className="tape__burst is-left" aria-hidden>
        <i /> <i /> <i />
      </span>
      <span className="tape__band">{children}</span>
      <span className="tape__burst is-right" aria-hidden>
        <i /> <i /> <i />
      </span>
    </Tag>
  );
}

/** The Soltopia wordmark: Luckiest Guy, thick comic outline, Solana purple-to-mint fill. Text, so it stays sharp at any size. */
export function Logo({ className = "", size = "md" }: { className?: string; size?: "sm" | "md" | "lg" }) {
  return (
    <span className={`logo-word logo-word--${size} ${className}`} role="img" aria-label="Soltopia">
      <span className="logo-word__text" data-text="SOLTOPIA" aria-hidden>
        SOLTOPIA
      </span>
    </span>
  );
}

export function ArtSlot({ id, className = "", decorative, alt }: { id: string; className?: string; decorative?: boolean; alt?: string }) {
  const a = asset(id);
  if (a.file) {
    return <img src={a.file} alt={decorative ? "" : (alt ?? a.what)} className={`ui-art ${className}`} style={{ aspectRatio: String(a.ratio) }} />;
  }
  return (
    <div className={`ui-art ui-art--todo ${className}`} style={{ aspectRatio: String(a.ratio) }} role={decorative ? undefined : "img"} aria-label={decorative ? undefined : `${a.what} (art coming)`} aria-hidden={decorative || undefined} title={`Art slot: ${a.id}`}>
      {!decorative && <span>{a.what}</span>}
    </div>
  );
}

export function Stars({ n, of = 3 }: { n: number; of?: number }) {
  return (
    <span className="ui-stars" aria-label={`${n} of ${of} stars`}>
      {Array.from({ length: of }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" className={i < n ? "is-on" : ""} aria-hidden>
          <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />
        </svg>
      ))}
    </span>
  );
}
