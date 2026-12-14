"use client";
// Reusable UI primitives for the redesign. Visual tokens live in src/app/play/play.css
// (prefixed .ui-), so ChatGPT's approved design can restyle them in one place.
import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { asset } from "@/content/assets";
import { isMuted, onMuteChange, setMuted, setSfxVolume, sfxVolume } from "@/lib/sound";
import { musicOn, musicVolume, setMusicOn, setMusicVolume } from "@/lib/music";
import { isNight, onNightChange, setNight } from "@/lib/night";
import { sfx } from "@/lib/synth";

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
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="sound-toggle__icon" src={muted ? "/art/flat/ui/sound_off.webp" : "/art/flat/ui/sound_on.webp"} alt="" aria-hidden="true" width={128} height={128} />
      {withLabel && <span>{muted ? "Sound off" : "Sound on"}</span>}
    </button>
  );
}

/** The speaker on every screen (owner 2026-12-14: "we'll need a volume toggle for sound"). A tap mutes or unmutes
 *  everything; the caret (or a long press on the speaker) opens Music and Sound-effects sliders. Same saved settings
 *  as SoundSettings on Sollie's screen, so the two stay in sync. `up`: the sliders open above (bottom of the screen). */
export function VolumeControl({ className = "", up }: { className?: string; up?: boolean }) {
  const [, bump] = useState(0);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const press = useRef<{ t: ReturnType<typeof setTimeout> | null; long: boolean }>({ t: null, long: false });
  useEffect(() => {
    setReady(true);
    const a = onMuteChange(() => bump((n) => n + 1));
    const b = onNightChange(() => bump((n) => n + 1));
    return () => { a(); b(); };
  }, []);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  const muted = ready && isMuted();
  const music = ready ? (musicOn() ? musicVolume() : 0) : 0.5;
  const fx = ready ? sfxVolume() : 0.8;
  const night = ready && isNight();
  const down = () => {
    press.current.long = false;
    press.current.t = setTimeout(() => { press.current.long = true; setOpen(true); }, 500);
  };
  const up_ = () => { if (press.current.t) clearTimeout(press.current.t); };
  return (
    <div className={`vol${open ? " is-open" : ""}${muted ? " is-muted" : ""}${up ? " vol--up" : ""} ${className}`} ref={box}>
      <button
        type="button"
        className="vol__speaker"
        aria-pressed={muted}
        aria-label={muted ? "Sound is off. Turn sound on" : "Sound is on. Turn sound off"}
        data-sfx={muted ? "none" : "tap"}
        onPointerDown={down}
        onPointerUp={up_}
        onPointerLeave={up_}
        onContextMenu={(e) => e.preventDefault()}
        onClick={() => { if (press.current.long) return; setMuted(!muted); }}
      >
        <svg viewBox="0 0 24 24" aria-hidden>
          <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" />
          {muted ? (
            <path d="M15.5 9.5l5 5m0-5l-5 5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          ) : (
            <path d="M15.5 9a4 4 0 0 1 0 6M17.8 6.5a7.5 7.5 0 0 1 0 11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
          )}
        </svg>
      </button>
      <button type="button" className="vol__more" aria-expanded={open} aria-label="Volume settings" data-sfx="none" onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 12 12" aria-hidden><path d="M3 4.5l3 3 3-3" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      {open && (
        <div className="vol__pop" role="group" aria-label="Sound and display">
          <label className="vol__row">
            <span>Music</span>
            <input type="range" min={0} max={1} step={0.05} value={muted ? 0 : music} onChange={(e) => {
              const v = Number(e.target.value);
              if (muted && v > 0) setMuted(false);
              if (v > 0 && !musicOn()) setMusicOn(true);
              setMusicVolume(v);
            }} />
          </label>
          <label className="vol__row">
            <span>Sound effects</span>
            <input type="range" min={0} max={1} step={0.05} value={muted ? 0 : fx} onChange={(e) => {
              const v = Number(e.target.value);
              if (muted && v > 0) setMuted(false);
              setSfxVolume(v);
            }} onPointerUp={() => sfx("hit")} />
          </label>
          <button type="button" className="vol__mute" onClick={() => setMuted(!muted)}>{muted ? "Turn sound on" : "Mute everything"}</button>
          {/* Night mode (owner 2026-12-14): follows the device until picked here; the pick is saved. */}
          <button type="button" className="vol__night" role="switch" aria-checked={night} onClick={() => setNight(!night)}>
            <svg viewBox="0 0 24 24" aria-hidden>
              {night ? (
                <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="currentColor" />
              ) : (
                <g stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="4.2" fill="currentColor" stroke="none" /><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" /></g>
              )}
            </svg>
            <span>{night ? "Night mode on" : "Night mode off"}</span>
          </button>
        </div>
      )}
    </div>
  );
}

/** Sound settings: sound on/off, music on/off, and a volume for each. Saved on this device. */
export function SoundSettings() {
  const [, bump] = useState(0);
  useEffect(() => onMuteChange(() => bump((n) => n + 1)), []);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  if (!ready) return null;
  const muted = isMuted();
  return (
    <div className="sound-settings" role="group" aria-label="Sound">
      <label className="sound-settings__row">
        <span>Sound</span>
        <input type="checkbox" role="switch" checked={!muted} onChange={(e) => setMuted(!e.target.checked)} />
      </label>
      <label className="sound-settings__row">
        <span>Sound volume</span>
        <input type="range" min={0} max={1} step={0.05} value={sfxVolume()} disabled={muted} onChange={(e) => setSfxVolume(Number(e.target.value))} onPointerUp={() => sfx("hit")} />
      </label>
      <label className="sound-settings__row">
        <span>Music</span>
        <input type="checkbox" role="switch" checked={musicOn()} disabled={muted} onChange={(e) => setMusicOn(e.target.checked)} />
      </label>
      <label className="sound-settings__row">
        <span>Music volume</span>
        <input type="range" min={0} max={1} step={0.05} value={musicVolume()} disabled={muted || !musicOn()} onChange={(e) => setMusicVolume(Number(e.target.value))} />
      </label>
    </div>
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

/** The official Soltopia logo: paper-cut waves, a gold coin sun and flying gold coins behind white 3D letters (logo 67, locked 2026-12-11; 4K master in art/source/logo/final_4k). */
export function Logo({ className = "", size = "md" }: { className?: string; size?: "sm" | "md" | "lg" }) {
  return <img src="/brand/logo.webp" alt="Soltopia" width={1200} height={751} className={`logo-img logo-img--${size} ${className}`} />;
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
