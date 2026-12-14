"use client";
// Background music (owner 2026-12-13: "VFX AND MUSIC + SOUND FOR EVERYTHING").
//   island: the learning track (home, map, lessons, world screens, notebook, story). A recorded song since
//   2026-12-14 (owner: "number 3 for learning is good"): "Hawaiian" by StudioKolomna, Pixabay Content License, see
//   public/audio/CREDITS.md. Streamed from an <audio> element (it never blocks the page) into the Web Audio graph,
//   looped by crossfading two players over the song's own fade-out/fade-in. Entering or leaving a fight crossfades.
//   shop: "Fresh Pineapple" by 9JackJack8 (owner 2026-12-14: "can we use number 1 when in the shop or buying
//   characters?"), on the shop, the islander picker and every sheet that spends $TOPIA. Island and shop crossfade
//   over about 1.5s; both are looped the same way.
//   Arena fights: duel rock made in code (lib/duelMusic.ts), a different song for every mentor, villain and boss.
// It never starts before the player's first tap, stops when sound is off or music is switched off, and pauses
// while the app is in the background. Its volume is separate from the sound effects'.
import { audio, isMuted, notifySound, onMuteChange, onUnlock } from "./sound.ts";
import { playDuel, stopDuel, type DuelTrackId } from "./duelMusic.ts";

type LoopId = "island" | "shop";
/** "island", "shop", or a fight song from FIGHT_TRACKS. */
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
export const MUSIC_DEFAULT = 0.3;

export const musicOn = () => typeof localStorage === "undefined" || localStorage.getItem(MUSIC_KEY) !== "off";
export function setMusicOn(on: boolean) {
  localStorage.setItem(MUSIC_KEY, on ? "on" : "off");
  notifySound();
  sync();
}
/** 0 to 1, default 0.3 (owner 2026-12-14: songs start at 30%). */
export function musicVolume(): number {
  if (typeof localStorage === "undefined") return MUSIC_DEFAULT;
  const raw = localStorage.getItem(MVOL_KEY);
  const v = Number(raw);
  return raw !== null && Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : MUSIC_DEFAULT;
}
export function setMusicVolume(v: number) {
  localStorage.setItem(MVOL_KEY, String(Math.max(0, Math.min(1, v))));
  notifySound();
  const c = audio();
  if (c && playing && isLoop(playing)) songs[playing]?.bus.gain.setTargetAtTime(songLevel(playing), c.currentTime, 0.05);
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
const songLevel = (id: LoopId) => level() * SONG_TRIM * SONGS[id].gain;
let duelBus: GainNode | null = null;
const isLoop = (id: TrackId): id is LoopId => id === "island" || id === "shop";

// ---------- The recorded songs: two <audio> players each, crossfading at the loop seam. ----------
type SongDef = { file: string; start: number; end: number; gain: number };
/** Loop points measured on the files (2026-12-14). Both are downbeats, so the jump keeps the beat; what lies after
 *  `end` (outro, reverb tail) never plays. `gain` evens out the two masters (measured mean level). */
export const SONGS: Record<LoopId, SongDef> = {
  // "Hawaiian": the quiet intro plays once (to 12.78 s), the body repeats; the outro from 140.58 s never plays.
  island: { file: "/audio/island_hawaiian.mp3", start: 12.78, end: 140.58, gain: 1 },
  // "Fresh Pineapple": 100 BPM, starts on the beat, 48 bars end at 115.22 s, then a reverb tail. 1.1 dB quieter.
  shop: { file: "/audio/shop_fresh_pineapple.mp3", start: 0.012, end: 115.22, gain: 1.13 },
};
export const SONG_FILE = SONGS.island.file;
/** Seconds of crossfade across the loop jump. */
const XF = 0.8;
type Song = { id: LoopId; bus: GainNode; els: HTMLAudioElement[]; gains: GainNode[]; cur: number; timer: ReturnType<typeof setInterval> | null; gen: number };
const songs: Partial<Record<LoopId, Song>> = {};
let want: TrackId | null = null;
let playing: TrackId | null = null;
/** Fades in and out (time constant, s), so entering or leaving a fight crossfades (about 2s). */
const FADE = 0.6;
/** Island to shop and back: a 1.5s crossfade (owner 2026-12-14). */
const SWAP = 1.5;

/** Built once per song per audio context: an element can only be wired into Web Audio once. */
function songOf(c: AudioContext, id: LoopId): Song {
  const have = songs[id];
  if (have) return have;
  const bus = c.createGain();
  bus.gain.value = 0;
  bus.connect(c.destination);
  const els: HTMLAudioElement[] = [], gains: GainNode[] = [];
  for (let k = 0; k < 2; k++) {
    const el = new Audio();
    el.preload = k === 0 ? "auto" : "none";
    el.src = SONGS[id].file;
    const g = c.createGain();
    g.gain.value = k === 0 ? 1 : 0;
    c.createMediaElementSource(el).connect(g).connect(bus);
    els.push(el);
    gains.push(g);
  }
  return (songs[id] = { id, bus, els, gains, cur: 0, timer: null, gen: 0 });
}

/** Before the jump, parks the other player at the loop start; at the jump, starts it in step and crossfades. */
function seam(c: AudioContext, s: Song) {
  const { start, end } = SONGS[s.id];
  const a = s.els[s.cur], n = 1 - s.cur, b = s.els[n];
  const left = end - a.currentTime;
  if (left > 5 || a.paused) return;
  // The fade is centred on the jump when the loop start leaves room before it; otherwise it starts at the jump.
  const pre = Math.min(XF / 2, start);
  if (left > pre) {
    // Get ready: buffer the other player at the loop start.
    if (b.preload !== "auto") b.preload = "auto";
    const park = Math.max(0, start - 1);
    if (Math.abs(b.currentTime - park) > 0.5) b.currentTime = park;
    return;
  }
  // Same musical position on both: the other player starts as far before the loop start as this one is before the end.
  b.currentTime = Math.max(0, start - left);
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

/** Ramps a song's bus: a linear ramp over `secs` when swapping songs, else the usual soft fade. */
function ramp(c: AudioContext, g: AudioParam, to: number, secs: number | null) {
  const t = c.currentTime;
  g.cancelScheduledValues(t);
  if (secs) {
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(to, t + secs);
  } else g.setTargetAtTime(to, t, FADE);
}

function startSong(c: AudioContext, id: LoopId, swap: boolean) {
  const s = songOf(c, id);
  s.gen++;
  ramp(c, s.bus.gain, songLevel(id), swap ? SWAP : null);
  // Picks up where it left off (a fight or a shop visit in between doesn't restart the song).
  void s.els[s.cur].play().catch(() => {});
  if (!s.timer) s.timer = setInterval(() => seam(c, s), 40);
}
/** Fades a song out; it keeps playing under the next song's fade-in, then pauses. */
function fadeSong(id: LoopId, swap: boolean) {
  const c = audio();
  const s = songs[id];
  if (!c || !s) return;
  const my = ++s.gen;
  ramp(c, s.bus.gain, 0, swap ? SWAP : null);
  setTimeout(() => {
    if (my !== s.gen) return; // started again meanwhile
    if (s.timer) clearInterval(s.timer);
    s.timer = null;
    for (const el of s.els) el.pause();
  }, (swap ? SWAP + 0.2 : FADE * 4) * 1000);
}

function stop(next: TrackId | null) {
  if (playing && !isLoop(playing)) stopDuel();
  if (playing && isLoop(playing)) fadeSong(playing, !!next && isLoop(next));
  playing = null;
}

/** Starts, switches or stops the music to match what the screen wants and the player's settings. */
function sync() {
  const c = audio();
  const hidden = typeof document !== "undefined" && document.hidden;
  // A screen that spends $TOPIA holds the shop song over the learning song; fights keep their own songs.
  const screen = want === "island" && shopHolds > 0 ? "shop" : want;
  const target = c && screen && musicOn() && !isMuted() && !hidden ? screen : null;
  if (target === playing) return;
  const was = playing;
  stop(target);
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
  startSong(c, target, !!was && isLoop(was));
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

let shopHolds = 0;
/**
 * While a screen or sheet that spends $TOPIA is open (shop, islander picker, unlock sheets), the shop song plays
 * instead of the learning song (owner 2026-12-14). Holds nest; returns the release.
 */
export function holdShopMusic(): () => void {
  shopHolds++;
  sync();
  let done = false;
  return () => {
    if (done) return;
    done = true;
    shopHolds = Math.max(0, shopHolds - 1);
    sync();
  };
}
