"use client";
// Background music made in code (owner 2026-12-13: "VFX AND MUSIC + SOUND FOR EVERYTHING"). No files, no licences.
//   island: a calm loop for the menus, map and lessons, played by the tiny step sequencer below.
//   Arena fights: duel rock (lib/duelMusic.ts), a different song for every mentor, villain and boss (FIGHT_TRACKS).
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
} as const satisfies { mentor: Record<string, DuelTrackId>; villain: Record<string, DuelTrackId>; islander: DuelTrackId; rival: DuelTrackId };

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
  if (bus && c) bus.gain.setTargetAtTime(level(), c.currentTime, 0.05);
  if (duelBus && c) duelBus.gain.setTargetAtTime(duelLevel(), c.currentTime, 0.05);
}
/** Music sits well under the sound effects. */
const level = () => 0.22 * musicVolume();
/** The duel engine runs through its own compressor and limiter, so it needs a much lower send to sit at the same
 *  place under the sound effects (measured in the browser, 2026-12-13). */
const DUEL_TRIM = 0.35;
const duelLevel = () => level() * DUEL_TRIM;
let duelBus: GainNode | null = null;
const isLoop = (id: TrackId): id is LoopId => id === "island";

// ---------- The tracks. An 8th-note grid; 8 steps a bar; "." holds or rests. ----------
type Track = {
  bpm: number;
  lead: string;
  bass: string;
  /** One chord per bar (held softly), or none. */
  pad?: string[];
  kick: string;
  snare: string;
  hat: string;
  leadWave: OscillatorType;
  bassWave: OscillatorType;
  leadLevel: number;
};

export const TRACKS: Record<LoopId, Track> = {
  // C - Am - F - G, easy and sunny.
  island: {
    bpm: 100,
    lead: "E5 . G5 . A5 G5 E5 . | C5 . E5 . D5 C5 A4 . | A4 . C5 . D5 . C5 A4 | G4 . B4 . D5 . . .",
    bass: "C2 . . . G2 . . . | A1 . . . E2 . . . | F1 . . . C2 . . . | G1 . . . D2 . B1 .",
    pad: ["C4 E4 G4", "A3 C4 E4", "F3 A3 C4", "G3 B3 D4"],
    kick: "x...x... | x...x... | x...x... | x...x...",
    snare: "........ | ........ | ........ | ......x.",
    hat: "..x...x. | ..x...x. | ..x...x. | ..x...x.",
    leadWave: "triangle",
    bassWave: "triangle",
    leadLevel: 0.16,
  },
};

const NOTE: Record<string, number> = { C: 0, "C#": 1, D: 2, "D#": 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, "A#": 10, B: 11 };
/** "A4" → 440 Hz. */
export function freq(n: string): number {
  const m = /^([A-G]#?)(-?\d)$/.exec(n);
  if (!m) throw new Error(`bad note ${n}`);
  const midi = (Number(m[2]) + 1) * 12 + NOTE[m[1]];
  return 440 * 2 ** ((midi - 69) / 12);
}
/** A line of tokens, bars split by "|". */
export const steps = (line: string) => line.replace(/\|/g, " ").split(/\s+/).filter(Boolean);

// ---------- The player. ----------
let bus: GainNode | null = null;
let want: TrackId | null = null;
let playing: TrackId | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
let step = 0;
let nextAt = 0;

function voice(c: AudioContext, o: { type: OscillatorType; f: number; at: number; dur: number; level: number; filter?: number }) {
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = o.type;
  osc.frequency.value = o.f;
  g.gain.setValueAtTime(0, o.at);
  g.gain.linearRampToValueAtTime(o.level, o.at + 0.01);
  g.gain.setTargetAtTime(0, o.at + o.dur * 0.6, o.dur * 0.25);
  let n: AudioNode = osc;
  if (o.filter) {
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = o.filter;
    n = osc.connect(lp);
  }
  n.connect(g).connect(bus!);
  osc.start(o.at);
  osc.stop(o.at + o.dur + 0.3);
}

function drum(c: AudioContext, kind: "kick" | "snare" | "hat", at: number) {
  if (kind === "kick") {
    const o = c.createOscillator();
    const g = c.createGain();
    o.frequency.setValueAtTime(140, at);
    o.frequency.exponentialRampToValueAtTime(45, at + 0.12);
    g.gain.setValueAtTime(0.55, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.16);
    o.connect(g).connect(bus!);
    o.start(at);
    o.stop(at + 0.2);
    return;
  }
  const dur = kind === "snare" ? 0.12 : 0.03;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = kind === "snare" ? "bandpass" : "highpass";
  f.frequency.value = kind === "snare" ? 1800 : 7000;
  const g = c.createGain();
  g.gain.setValueAtTime(kind === "snare" ? 0.3 : 0.1, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(f).connect(g).connect(bus!);
  src.start(at);
}

/** Schedules the notes of the next ~120 ms (the usual Web Audio look-ahead pattern). */
function tick() {
  const c = audio();
  if (!c || !playing || !bus || !isLoop(playing)) return;
  const t = TRACKS[playing];
  const lead = steps(t.lead), bass = steps(t.bass), kick = steps(t.kick).join(""), snare = steps(t.snare).join(""), hat = steps(t.hat).join("");
  const len = lead.length;
  const dt = 60 / t.bpm / 2;
  while (nextAt < c.currentTime + 0.12) {
    const k = step % len;
    const holdLen = (arr: string[]) => {
      let n = 1;
      while (arr[(k + n) % len] === "." && n < 8) n++;
      return n;
    };
    if (lead[k] !== ".") voice(c, { type: t.leadWave, f: freq(lead[k]), at: nextAt, dur: dt * holdLen(lead), level: t.leadLevel, filter: 2600 });
    if (bass[k] !== ".") voice(c, { type: t.bassWave, f: freq(bass[k]), at: nextAt, dur: dt * holdLen(bass) * 0.9, level: 0.16, filter: 700 });
    if (t.pad && k % 8 === 0) for (const n of t.pad[k / 8].split(" ")) voice(c, { type: "sine", f: freq(n), at: nextAt, dur: dt * 8, level: 0.035 });
    if (kick[k] === "x") drum(c, "kick", nextAt);
    if (snare[k] === "x") drum(c, "snare", nextAt);
    if (hat[k] === "x") drum(c, "hat", nextAt);
    nextAt += dt;
    step++;
  }
}

function stop() {
  const c = audio();
  if (playing && !isLoop(playing)) stopDuel();
  if (timer) clearInterval(timer);
  timer = null;
  if (bus && c) {
    const old = bus;
    old.gain.setTargetAtTime(0, c.currentTime, 0.15);
    setTimeout(() => old.disconnect(), 1200);
  }
  bus = null;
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
  bus = c.createGain();
  bus.gain.setValueAtTime(0, c.currentTime);
  bus.gain.setTargetAtTime(level(), c.currentTime, 0.4);
  bus.connect(c.destination);
  step = 0;
  nextAt = c.currentTime + 0.1;
  timer = setInterval(tick, 25);
  tick();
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
