"use client";
// Game sounds. Free CC0 files from Kenney (Interface Sounds + Music Jingles), in public/sfx
// with their licence files. Web Audio, no library: files load on the first tap (browsers
// block sound before that), and the player can mute; the choice is kept on this device.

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
let ctx: AudioContext | null = null;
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

export function onMuteChange(l: () => void) {
  listeners.add(l);
  return () => void listeners.delete(l);
}

function unlock() {
  if (ctx || typeof window === "undefined") return;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  for (const name of Object.keys(SFX) as SfxName[]) {
    fetch(SFX[name].file)
      .then((r) => r.arrayBuffer())
      .then((b) => ctx!.decodeAudioData(b))
      .then((buf) => void buffers.set(name, buf))
      .catch(() => {}); // a missing sound never breaks the game
  }
}

export function play(name: SfxName) {
  if (isMuted() || !ctx) return;
  const buf = buffers.get(name);
  if (!buf) return;
  if (ctx.state === "suspended") void ctx.resume();
  const src = ctx.createBufferSource();
  const g = ctx.createGain();
  g.gain.value = SFX[name].gain;
  src.buffer = buf;
  src.connect(g).connect(ctx.destination);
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
