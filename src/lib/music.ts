"use client";
// Background music made in code (owner 2026-12-13: "VFX AND MUSIC + SOUND FOR EVERYTHING"). No files, no licences.
//   island: soft lofi pop for learning (home, map, lessons, world screens, notebook, intro), played by the step
//   sequencer below. Entering or leaving a fight crossfades between the two.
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
  if (loop && c) loop.bus.gain.setTargetAtTime(level(), c.currentTime, 0.05);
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
  /** Melody, on soft electric-piano keys. */
  lead: string;
  bass: string;
  /** One chord per bar on the keys, or none. */
  pad?: string[];
  kick: string;
  snare: string;
  hat: string;
  leadLevel: number;
  /** How late the off-beat 8ths land, as a share of an 8th (0 = straight). */
  swing: number;
  /** Lowpass on the whole loop, Hz: lower is warmer. */
  tone: number;
};

export const TRACKS: Record<LoopId, Track> = {
  // Soft lofi pop for learning (owner 2026-12-13: "soft and lofi pop soft"): Fmaj7 - Em7 - Dm9 - Cmaj7 on mellow
  // electric-piano keys, a sparse melody, round bass, soft swung drums, a little tape wobble and vinyl crackle.
  island: {
    bpm: 80,
    lead: "E5 . . C5 D5 . . . | B4 . . G4 A4 . . . | A4 . C5 . D5 . C5 A4 | G4 . . . E4 . . .",
    bass: "F2 . . . . . C2 . | E2 . . . . . B1 . | D2 . . . . . A1 . | C2 . . . G1 . . .",
    pad: ["F3 A3 C4 E4", "E3 G3 B3 D4", "D3 F3 A3 C4 E4", "C3 E3 G3 B3 D4"],
    kick: "x....x.. | x....x.. | x....x.. | x....xx.",
    snare: "..x...x. | ..x...x. | ..x...x. | ..x...x.",
    hat: "xxxxxxxx | xxxxxxxx | xxxxxxxx | xxxxxx.x",
    leadLevel: 0.11,
    swing: 0.22,
    tone: 2200,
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
type Loop = { id: LoopId; bus: GainNode; input: AudioNode; timer: ReturnType<typeof setInterval>; step: number; nextAt: number; extra: AudioScheduledSourceNode[] };
let loop: Loop | null = null;
let want: TrackId | null = null;
let playing: TrackId | null = null;
/** Seconds for fades in and out, so entering or leaving a fight crossfades. */
const FADE = 0.6;

/** Mellow electric-piano key: a sine with a soft bell partial and a slow wobble, like worn tape. */
function keys(c: AudioContext, dest: AudioNode, f: number, at: number, dur: number, level: number) {
  const g = c.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(level, at + 0.008);
  g.gain.setTargetAtTime(level * 0.45, at + 0.01, 0.35);
  g.gain.setTargetAtTime(0, at + dur, 0.25);
  g.connect(dest);
  const end = at + dur + 1.4;
  const body = c.createOscillator();
  body.type = "sine";
  body.frequency.value = f;
  body.connect(g);
  const bell = c.createOscillator(), bg = c.createGain();
  bell.type = "sine";
  bell.frequency.value = f * 4;
  bg.gain.setValueAtTime(0.18, at);
  bg.gain.exponentialRampToValueAtTime(0.001, at + 0.25);
  bell.connect(bg).connect(g);
  const wob = c.createOscillator(), wg = c.createGain();
  wob.frequency.value = 0.6;
  wg.gain.value = 5; // cents
  wob.connect(wg);
  wg.connect(body.detune);
  wg.connect(bell.detune);
  for (const o of [body, bell, wob]) { o.start(at); o.stop(end); }
}

function bassNote(c: AudioContext, dest: AudioNode, f: number, at: number, dur: number) {
  const o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter();
  o.type = "triangle";
  o.frequency.value = f;
  lp.type = "lowpass";
  lp.frequency.value = 420;
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(0.2, at + 0.02);
  g.gain.setTargetAtTime(0.12, at + 0.03, 0.3);
  g.gain.setTargetAtTime(0, at + dur, 0.12);
  o.connect(lp).connect(g).connect(dest);
  o.start(at);
  o.stop(at + dur + 0.8);
}

let noise: AudioBuffer | null = null;
function noiseBuf(c: AudioContext) {
  if (noise && noise.sampleRate === c.sampleRate) return noise;
  noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noise;
}
function hit(c: AudioContext, dest: AudioNode, at: number, o: { type: BiquadFilterType; f: number; level: number; dur: number }) {
  const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  src.buffer = noiseBuf(c);
  f.type = o.type;
  f.frequency.value = o.f;
  g.gain.setValueAtTime(o.level, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + o.dur);
  src.connect(f).connect(g).connect(dest);
  src.start(at, Math.random() * 0.5);
  src.stop(at + o.dur + 0.05);
}
/** Soft drums: a round low kick, a brushed snare, quiet hats. */
function drum(c: AudioContext, dest: AudioNode, kind: "kick" | "snare" | "hat", at: number, accent: boolean) {
  if (kind === "kick") {
    const o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(110, at);
    o.frequency.exponentialRampToValueAtTime(42, at + 0.14);
    g.gain.setValueAtTime(0.42, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
    o.connect(g).connect(dest);
    o.start(at);
    o.stop(at + 0.35);
  } else if (kind === "snare") {
    hit(c, dest, at, { type: "bandpass", f: 1500, level: 0.11, dur: 0.18 });
    hit(c, dest, at, { type: "lowpass", f: 700, level: 0.06, dur: 0.1 });
  } else hit(c, dest, at, { type: "highpass", f: 7000, level: accent ? 0.035 : 0.02, dur: 0.035 });
}

/** A quiet loop of vinyl hiss and crackle under the music. */
function crackle(c: AudioContext, dest: AudioNode) {
  const len = c.sampleRate * 3;
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.012 + (Math.random() < 0.0004 ? (Math.random() * 2 - 1) * 0.5 : 0);
  const src = c.createBufferSource(), hp = c.createBiquadFilter(), g = c.createGain();
  src.buffer = buf;
  src.loop = true;
  hp.type = "highpass";
  hp.frequency.value = 1200;
  g.gain.value = 0.35;
  src.connect(hp).connect(g).connect(dest);
  src.start();
  return src;
}

/** Schedules the notes of the next ~120 ms (the usual Web Audio look-ahead pattern). */
function tick(l: Loop) {
  const c = audio();
  if (!c) return;
  const t = TRACKS[l.id];
  const lead = steps(t.lead), bass = steps(t.bass), kick = steps(t.kick).join(""), snare = steps(t.snare).join(""), hat = steps(t.hat).join("");
  const len = lead.length;
  const dt = 60 / t.bpm / 2;
  while (l.nextAt < c.currentTime + 0.12) {
    const k = l.step % len;
    const at = l.nextAt + (k % 2 ? dt * t.swing : 0);
    const holdLen = (arr: string[]) => {
      let n = 1;
      while (arr[(k + n) % len] === "." && n < 8) n++;
      return n;
    };
    if (lead[k] !== ".") keys(c, l.input, freq(lead[k]), at, dt * holdLen(lead), t.leadLevel);
    if (bass[k] !== ".") bassNote(c, l.input, freq(bass[k]), at, dt * holdLen(bass) * 0.9);
    // The chord: struck on the bar, touched again softly just after beat 3.
    if (t.pad && (k % 8 === 0 || k % 8 === 5)) for (const n of t.pad[Math.floor(k / 8)].split(" ")) keys(c, l.input, freq(n), at, k % 8 ? dt * 3 : dt * 5, k % 8 ? 0.025 : 0.04);
    if (kick[k] === "x") drum(c, l.input, "kick", at, true);
    if (snare[k] === "x") drum(c, l.input, "snare", at, true);
    if (hat[k] === "x") drum(c, l.input, "hat", at, k % 2 === 0);
    l.nextAt += dt;
    l.step++;
  }
}

function startLoop(c: AudioContext, id: LoopId) {
  const bus = c.createGain();
  bus.gain.setValueAtTime(0, c.currentTime);
  bus.gain.setTargetAtTime(level(), c.currentTime, FADE);
  bus.connect(c.destination);
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = TRACKS[id].tone;
  lp.Q.value = 0.5;
  lp.connect(bus);
  const l: Loop = { id, bus, input: lp, step: 0, nextAt: c.currentTime + 0.1, extra: [crackle(c, bus)], timer: setInterval(() => tick(l), 25) };
  tick(l);
  return l;
}
/** Fades a loop out while it keeps playing, so the next song crossfades in over it. */
function fadeLoop(l: Loop) {
  const c = audio();
  if (!c) return;
  l.bus.gain.cancelScheduledValues(c.currentTime);
  l.bus.gain.setTargetAtTime(0, c.currentTime, FADE);
  setTimeout(() => {
    clearInterval(l.timer);
    for (const x of l.extra) try { x.stop(); } catch { /* already stopped */ }
  }, FADE * 4000);
  setTimeout(() => l.bus.disconnect(), FADE * 4000 + 1500);
}

function stop() {
  if (playing && !isLoop(playing)) stopDuel();
  if (loop) fadeLoop(loop);
  loop = null;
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
  loop = startLoop(c, target);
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
