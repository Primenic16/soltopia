"use client";
// Game sounds. Free CC0 files from Kenney (Interface Sounds + Music Jingles), in public/sfx
// with their licence files. Web Audio, no library: files load on the first tap (browsers
// block sound before that), and the player can mute; the choice is kept on this device.
import { haptic } from "@/lib/native";

export const SFX = {
  tap: { file: "/sfx/tap.mp3", gain: 0.35 }, // any button
  select: { file: "/sfx/select.mp3", gain: 0.4 }, // match/order/fill tiles and chips
  correct: { file: "/sfx/correct.mp3", gain: 0.5 },
  wrong: { file: "/sfx/wrong.mp3", gain: 0.35 }, // kept soft on purpose
  data: { file: "/sfx/data.mp3", gain: 0.4 }, // real CoinGecko data arrived
  clear: { file: "/sfx/clear.mp3", gain: 0.55 }, // mission cleared (steel drums)
  levelup: { file: "/sfx/levelup.mp3", gain: 0.55 }, // world complete / mastery
} as const;
export type SfxName = keyof typeof SFX;

const KEY = "soltopia.sound";
const VOL_KEY = "soltopia.volume";
let ctx: AudioContext | null = null;
/** Sound effects go through this bus, music through its own (lib/music.ts), so each has its own volume. */
let sfxBus: GainNode | null = null;
const unlockListeners = new Set<() => void>();
const buffers = new Map<SfxName, AudioBuffer>();
const listeners = new Set<() => void>();

export function isMuted(): boolean {
  if (typeof localStorage === "undefined") return false;
  return localStorage.getItem(KEY) === "off";
}

export function setMuted(m: boolean) {
  localStorage.setItem(KEY, m ? "off" : "on");
  listeners.forEach((l) => l());
}

/** Sound-effect volume, 0 to 1 (default 0.8). Kept on this device. */
export function sfxVolume(): number {
  if (typeof localStorage === "undefined") return 0.8;
  const v = Number(localStorage.getItem(VOL_KEY));
  return localStorage.getItem(VOL_KEY) !== null && Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.8;
}
export function setSfxVolume(v: number) {
  localStorage.setItem(VOL_KEY, String(Math.max(0, Math.min(1, v))));
  if (sfxBus && ctx) sfxBus.gain.setTargetAtTime(sfxVolume(), ctx.currentTime, 0.02);
  listeners.forEach((l) => l());
}

/** The shared audio context once the player has tapped (null before: browsers block sound until then). */
export const audio = () => ctx;
/** Where sound effects connect. */
export const sfxOut = () => sfxBus;
/** Runs when audio unlocks (or at once if it already has). */
export function onUnlock(l: () => void) {
  if (ctx) l();
  else unlockListeners.add(l);
  return () => void unlockListeners.delete(l);
}
/** Notifies the sound settings (used by the music settings too). */
export const notifySound = () => listeners.forEach((l) => l());

export function onMuteChange(l: () => void) {
  listeners.add(l);
  return () => void listeners.delete(l);
}

function unlock() {
  if (ctx || typeof window === "undefined") return;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  sfxBus = ctx.createGain();
  sfxBus.gain.value = sfxVolume();
  sfxBus.connect(ctx.destination);
  unlockListeners.forEach((l) => l());
  unlockListeners.clear();
  for (const name of Object.keys(SFX) as SfxName[]) {
    fetch(SFX[name].file)
      .then((r) => r.arrayBuffer())
      .then((b) => ctx!.decodeAudioData(b))
      .then((buf) => void buffers.set(name, buf))
      .catch(() => {}); // a missing sound never breaks the game
  }
}

/**
 * "Ka-ching!" for a right answer (owner, 2026-12-11: "like receiving cash"). Made in code, no file:
 * a short noisy "ka" (the register drawer), then a bright two-note bell "ching" that rings out.
 */
export function kaching() {
  if (isMuted() || !ctx) return;
  if (ctx.state === "suspended") void ctx.resume();
  const t = ctx.currentTime + 0.01;
  const out = ctx.createGain();
  out.gain.value = 0.55;
  out.connect(sfxBus ?? ctx.destination);

  // "ka": 40 ms of filtered noise with a sharp attack
  const len = Math.floor(ctx.sampleRate * 0.05);
  const noise = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
  const ns = ctx.createBufferSource();
  ns.buffer = noise;
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 1800;
  bp.Q.value = 0.9;
  const ng = ctx.createGain();
  ng.gain.value = 0.9;
  ns.connect(bp).connect(ng).connect(out);
  ns.start(t);

  // "ching": two bell strikes (E7 then G#7 shimmer), each a few bright partials ringing out
  const bell = (at: number, base: number, level: number, ring: number) => {
    for (const [mult, amp] of [[1, 1], [2.01, 0.5], [2.76, 0.32], [5.4, 0.16]] as const) {
      const o = ctx!.createOscillator();
      const g = ctx!.createGain();
      o.type = "sine";
      o.frequency.value = base * mult;
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(level * amp, at + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, at + ring);
      o.connect(g).connect(out);
      o.start(at);
      o.stop(at + ring + 0.05);
    }
  };
  bell(t + 0.06, 2637, 0.32, 0.5);
  bell(t + 0.13, 3322, 0.36, 0.9);
}

export function play(name: SfxName) {
  haptic(name); // store app only; a no-op on the web
  if (isMuted() || !ctx) return;
  const buf = buffers.get(name);
  if (!buf) return;
  if (ctx.state === "suspended") void ctx.resume();
  const src = ctx.createBufferSource();
  const g = ctx.createGain();
  g.gain.value = SFX[name].gain;
  src.buffer = buf;
  src.connect(g).connect(sfxBus ?? ctx.destination);
  src.start();
}

let installed = false;
/** Once per page: unlock audio on the first tap, and give every button a tap sound.
 *  A button can choose its own sound with data-sfx="correct", or none with data-sfx="none". */
export function installSounds() {
  if (installed || typeof document === "undefined") return;
  installed = true;
  document.addEventListener("pointerdown", unlock, { capture: true, passive: true });
  document.addEventListener("keydown", unlock, { capture: true, passive: true });
  document.addEventListener(
    "click",
    (e) => {
      const el = (e.target as Element | null)?.closest?.("button, a.ui-btn") as HTMLElement | null;
      if (!el || (el as HTMLButtonElement).disabled) return;
      const pick = el.dataset.sfx ?? (el.matches(".tile, .chip, .fill__blank") ? "select" : "tap");
      if (pick !== "none" && pick in SFX) play(pick as SfxName);
    },
    { capture: true },
  );
}
