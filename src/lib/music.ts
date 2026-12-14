"use client";
// Background music (owner 2026-12-13: "VFX AND MUSIC + SOUND FOR EVERYTHING").
//   island: the learning track (home, map, lessons, world screens, notebook, story). A recorded song since
//   2026-12-14 (owner: "number 3 for learning is good"): "Hawaiian" by StudioKolomna, Pixabay Content License, see
//   public/audio/CREDITS.md. Streamed from an <audio> element (it never blocks the page) into the Web Audio graph,
//   looped by crossfading two players over the song's own fade-out/fade-in. Entering or leaving a fight crossfades.
//   Arena fights: duel rock made in code (lib/duelMusic.ts), a different song for every mentor, villain and boss.
// It never starts before the player's first tap, stops when sound is off or music is switched off, and pauses
// while the app is in the background. Its volume is separate from the sound effects'.
import { audio, isMuted, notifySound, onMuteChange, onUnlock } from "./sound.ts";
import { playDuel, stopDuel, type DuelTrackId } from "./duelMusic.ts";

type LoopId = "island";
/** "island", or a fight song from FIGHT_TRACKS. */
export type TrackId = LoopId | DuelTrackId;

/** Which song plays in which fight (owner 2026-12-13: every fight distinct; villains darker; the Council heaviest). */
export const FIGHT_TRACKS = {
  mentor: {
    "crypto-basics": "plaza", // Ellie: bright, bouncy, the one major-key song
    "wallets-safety": "square", // Bernie: confident march, piano lead, water
    "market-fundamentals": "harbor", // Ali: night harbour, synth pulse, rain
    "reading-charts": "moon-base", // Kim: climbing riff, like a building going up
    "risk-strategy": "dojo", // Paul: measured, koto riff, flute, taiko
    "solana-onchain": "orbital", // Ravi: sequencer pulse, bleeps
  },
  villain: {
    nocoin: "backstage", // creeping noir, cello lead
    "vault-ghost": "sunken-vault", // slow tide, choir, drips
    "rug-rascal": "bear-market", // exotic phrygian stabs, wind
    "stable-wizard": "cold-vault", // cold, climbing, wind
    "yield-baron": "forge", // slow villain chug, fire
    "exchange-king": "war-boulevard", // fast clash riff, brass, taiko
    syndicate: "hideout", // fortress gates: fast, creeping, supersaw
    mastermind: "red-market", // the Council: heaviest and fastest, double kick, war drums, alarm
  },
  islander: "duel",
  rival: "candles",
  /** "Find a player" is not built yet; it gets the islanders' song when it is. */
  pvp: "duel",
} as const satisfies { mentor: Record<string, DuelTrackId>; villain: Record<string, DuelTrackId>; islander: DuelTrackId; rival: DuelTrackId; pvp: DuelTrackId };

const MUSIC_KEY = "soltopia.music";
const MVOL_KEY = "soltopia.music.volume";

export const musicOn = () => typeof localStorage === "undefined" || localStorage.getItem(MUSIC_KEY) !== "off";
export function setMusicOn(on: boolean) {
  localStorage.setItem(MUSIC_KEY, on ? "on" : "off");
  notifySound();
  sync();
}
/** 0 to 1, default 0.5. */
export function musicVolume(): number {
  if (typeof localStorage === "undefined") return 0.5;
  const raw = localStorage.getItem(MVOL_KEY);
  const v = Number(raw);
  return raw !== null && Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.5;
}
export function setMusicVolume(v: number) {
  localStorage.setItem(MVOL_KEY, String(Math.max(0, Math.min(1, v))));
  notifySound();
  const c = audio();
  if (song && c && playing === "island") song.bus.gain.setTargetAtTime(songLevel(), c.currentTime, 0.05);
  if (duelBus && c) duelBus.gain.setTargetAtTime(duelLevel(), c.currentTime, 0.05);
}
/** Music sits well under the sound effects. */
const level = () => 0.22 * musicVolume();
/** The duel engine runs through its own compressor and limiter, so it needs a much lower send to sit at the same
 *  place under the sound effects (measured in the browser, 2026-12-13). */
const DUEL_TRIM = 0.35;
const duelLevel = () => level() * DUEL_TRIM;
/** The recorded song is mastered loud (RMS about -9 dB), so it needs a low send to sit where the old code-made lofi
 *  sat, under the sound effects (measured in the browser, 2026-12-14). */
const SONG_TRIM = 0.3;
const songLevel = () => level() * SONG_TRIM;
let duelBus: GainNode | null = null;
const isLoop = (id: TrackId): id is LoopId => id === "island";

// ---------- The learning song: two <audio> players crossfading at the seam. ----------
export const SONG_FILE = "/audio/island_hawaiian.mp3";
/** The loop (measured on the file, 2026-12-14): the quiet intro plays once, then the song's body repeats. Both
 *  points are downbeats, where the intro ends (12.78 s) and where the outro starts (140.58 s), so jumping from one to the
 *  other with a short crossfade keeps the beat. The outro never plays. */
const LOOP_START = 12.78;
const LOOP_END = 140.58;
/** Seconds of crossfade across the jump, centred on it. */
const XF = 0.8;
type Song = { bus: GainNode; els: HTMLAudioElement[]; gains: GainNode[]; cur: number; timer: ReturnType<typeof setInterval> | null; gen: number };
let song: Song | null = null;
let want: TrackId | null = null;
let playing: TrackId | null = null;
/** Seconds for fades in and out, so entering or leaving a fight crossfades. */
const FADE = 0.6;

/** Built once per audio context: an element can only be wired into Web Audio once. */
function songOf(c: AudioContext): Song {
  if (song) return song;
  const bus = c.createGain();
  bus.gain.value = 0;
  bus.connect(c.destination);
  const els: HTMLAudioElement[] = [], gains: GainNode[] = [];
  for (let k = 0; k < 2; k++) {
    const el = new Audio();
    el.preload = k === 0 ? "auto" : "none";
    el.src = SONG_FILE;
    const g = c.createGain();
    g.gain.value = k === 0 ? 1 : 0;
    c.createMediaElementSource(el).connect(g).connect(bus);
    els.push(el);
    gains.push(g);
  }
  song = { bus, els, gains, cur: 0, timer: null, gen: 0 };
  return song;
}

/** Before the jump, parks the other player at the loop start; at the jump, starts it in step and crossfades. */
function seam(c: AudioContext, s: Song) {
  const a = s.els[s.cur], n = 1 - s.cur, b = s.els[n];
  const left = LOOP_END - a.currentTime;
  if (left > 5 || a.paused) return;
  if (left > XF / 2) {
    // Get ready: buffer the other player at the loop start.
    if (b.preload !== "auto") b.preload = "auto";
    if (Math.abs(b.currentTime - (LOOP_START - 1)) > 0.5) b.currentTime = LOOP_START - 1;
    return;
  }
  // Same musical position on both: the other player starts as far before LOOP_START as this one is before LOOP_END.
  b.currentTime = Math.max(0, LOOP_START - left);
  void b.play().catch(() => {});
  const t = c.currentTime;
  const out = s.gains[s.cur].gain, into = s.gains[n].gain;
  // Equal-power curves, so the level doesn't dip in the middle of the crossfade.
  const N = 32, down = new Float32Array(N), up = new Float32Array(N);
  for (let k = 0; k < N; k++) {
    const x = k / (N - 1);
    down[k] = Math.cos((x * Math.PI) / 2);
    up[k] = Math.sin((x * Math.PI) / 2);
  }
  out.cancelScheduledValues(t);
  out.setValueCurveAtTime(down, t, XF);
  into.cancelScheduledValues(t);
  into.setValueCurveAtTime(up, t, XF);
  setTimeout(() => a.pause(), (XF + 0.3) * 1000);
  s.cur = n;
}

function startSong(c: AudioContext) {
  const s = songOf(c);
  s.gen++;
  s.bus.gain.cancelScheduledValues(c.currentTime);
  s.bus.gain.setTargetAtTime(songLevel(), c.currentTime, FADE);
  // Picks up where it left off (a fight in between doesn't restart the song).
  void s.els[s.cur].play().catch(() => {});
  if (!s.timer) s.timer = setInterval(() => seam(c, s), 40);
}
/** Fades the song out; it keeps playing under the fight song's fade-in, then pauses. */
function fadeSong() {
  const c = audio();
  if (!c || !song) return;
  const s = song, my = ++s.gen;
  s.bus.gain.cancelScheduledValues(c.currentTime);
  s.bus.gain.setTargetAtTime(0, c.currentTime, FADE);
  setTimeout(() => {
    if (my !== s.gen) return; // started again meanwhile
    if (s.timer) clearInterval(s.timer);
    s.timer = null;
    for (const el of s.els) el.pause();
  }, FADE * 4000);
}

function stop() {
  if (playing && !isLoop(playing)) stopDuel();
  if (playing === "island") fadeSong();
  playing = null;
}

/** Starts, switches or stops the music to match what the screen wants and the player's settings. */
function sync() {
  const c = audio();
  const hidden = typeof document !== "undefined" && document.hidden;
  const target = c && want && musicOn() && !isMuted() && !hidden ? want : null;
  if (target === playing) return;
  stop();
  if (!target || !c) return;
  if (c.state === "suspended") void c.resume();
  playing = target;
  if (!isLoop(target)) {
    if (!duelBus) {
      duelBus = c.createGain();
      duelBus.connect(c.destination);
    }
    duelBus.gain.setValueAtTime(duelLevel(), c.currentTime);
    playDuel(target, c, duelBus);
    return;
  }
  startSong(c);
}

let wired = false;
/** The track this screen wants (null: silence). Safe to call before the first tap: it starts then. */
export function setTrack(id: TrackId | null) {
  want = id;
  if (!wired && typeof document !== "undefined") {
    wired = true;
    onUnlock(sync);
    onMuteChange(sync);
    document.addEventListener("visibilitychange", sync);
  }
  sync();
}
