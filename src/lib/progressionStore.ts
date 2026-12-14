"use client";
// Browser storage for progression (localStorage). One key, versioned.
// Kept separate from the pure rules so a server database can replace it later.
import { applyMentorFight, applyIslanderFight, applyVillainFight, toggleGear, type ArenaOutcome } from "./arena";
import type { VillainId } from "@/content/villains";
import { buy, buyFreeze, openChest, readTopia, referralReward, shareReward } from "./topia";
import { chargeScan } from "./scanner/scan";
import { useSyncExternalStore } from "react";
import {
  applyMissionResult,
  applyPlacement,
  applyRivalResult, applyQuestResult,
  emptyProgression,
  migrate,
  type ChainProof,
  type MissionResult,
  type PlacementScore,
  type ProgressionState,
  type RoastLevel,
} from "./progression";

const KEY = "soltopia.save.v3";
/** Earlier save key; read once and upgraded so nobody loses progress. */
const LEGACY_KEYS = ["soltopia.progression.v2"];
const SERVER: ProgressionState = emptyProgression();

let cache: ProgressionState = SERVER;
let loaded = false;
const listeners = new Set<() => void>();

function load(): ProgressionState {
  if (loaded) return cache;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY) ?? LEGACY_KEYS.map((k) => localStorage.getItem(k)).find(Boolean) ?? null;
    cache = raw ? migrate(JSON.parse(raw)) : emptyProgression();
  } catch {
    cache = emptyProgression();
  }
  return cache;
}

function save(next: ProgressionState) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage blocked: keep playing in memory */
  }
  listeners.forEach((l) => l());
}

// Another tab finished a mission: pick it up so rewards are not paid twice across tabs.
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY) return;
    loaded = false;
    load();
    listeners.forEach((l) => l());
  });
}

export function useProgression(): ProgressionState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    load,
    () => SERVER,
  );
}

export const localDay = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD

export const progression = {
  /** The current save, read once (for one-off decisions outside React, like a deep link). */
  get(): ProgressionState {
    return load();
  },
  /** Re-reads storage first so a stale tab cannot double-pay. */
  complete(result: MissionResult) {
    loaded = false;
    const { state, award } = applyMissionResult(load(), result, new Date(), localDay());
    save(state);
    return award;
  },
  /** Records the day's rival run; only the first finished run of a day counts. */
  rival(rivalDay: string, score: number, total: number, rivalScore: number) {
    loaded = false;
    const { state, award } = applyRivalResult(load(), rivalDay, localDay(), score, total, rivalScore, new Date());
    save(state);
    return award;
  },
  /** Opens an earned $TOPIA chest; returns the $TOPIA it held (0 if already open). */
  openChest(id: string) {
    loaded = false;
    const s = load();
    const r = openChest(readTopia(s.topia), id, new Date());
    save({ ...s, topia: r.state });
    return r.topia;
  },
  /** Buys one streak freeze with $TOPIA. */
  buyFreeze() {
    loaded = false;
    const s = load();
    const r = buyFreeze(readTopia(s.topia));
    if (r.ok) save({ ...s, topia: r.state });
    return r.ok;
  },
  /** Pays the once-a-day X share reward; returns the $TOPIA paid (0 if already paid today). */
  shared() {
    loaded = false;
    const s = load();
    const r = shareReward(readTopia(s.topia), localDay(), new Date());
    if (r.topia) save({ ...s, topia: r.state });
    return r.topia;
  },
  /** Pays referral rewards the server confirmed (lib/share.ts syncReferrals). */
  referralPaid(friends: number) {
    loaded = false;
    const s = load();
    const now = new Date();
    save({ ...s, topia: referralReward(readTopia(s.topia), friends, `referral-${now.getTime()}`, now) });
  },
  /** Records a mentor fight in the Arena; returns what it paid (lib/arena.ts). */
  arenaFight(world: string, outcome: ArenaOutcome) {
    loaded = false;
    const s = load();
    const r = applyMentorFight(readTopia(s.topia), world, outcome, localDay(), new Date());
    save({ ...s, topia: r.state });
    return r.award;
  },
  /** Records an islander fight (Arena): small win pay, same daily cap as mentor rematches. */
  arenaIslander(outcome: ArenaOutcome) {
    loaded = false;
    const s = load();
    const r = applyIslanderFight(readTopia(s.topia), outcome, localDay(), new Date());
    save({ ...s, topia: r.state });
    return r.award;
  },
  /** Records a Rug Mountain fight: first win returns the stolen $TOPIA and catches the villain for good. */
  arenaVillain(id: VillainId, outcome: ArenaOutcome) {
    loaded = false;
    const s = load();
    const r = applyVillainFight(readTopia(s.topia), id, outcome, localDay(), new Date());
    save({ ...s, topia: r.state });
    return r.award;
  },
  /** Puts Arena gear on or takes it off (2 slots). */
  toggleGear(gearId: string) {
    loaded = false;
    const s = load();
    save({ ...s, topia: toggleGear(readTopia(s.topia), gearId) });
  },
  /** Pays for one scan on Arnold's market screen. Called only after a scan found the token (lib/scanner/scan.ts). */
  payScan(price: number) {
    loaded = false;
    const s = load();
    const r = chargeScan(readTopia(s.topia), price);
    if (r.ok) save({ ...s, topia: r.state });
    return r.ok;
  },
  /** Buys a store item with $TOPIA. */
  buy(itemId: string, price: number) {
    loaded = false;
    const s = load();
    const r = buy(readTopia(s.topia), itemId, price);
    if (r.ok) save({ ...s, topia: r.state });
    return r.ok;
  },
  /** Records today's Daily Quest; only the first finished run of a day pays XP. */
  quest(correct: number, total: number) {
    loaded = false;
    const { state, award } = applyQuestResult(load(), localDay(), correct, total, new Date());
    save(state);
    return award;
  },
  /** Records a world skip test; a pass clears the world's mastery. */
  placement(worldId: string, masteryId: string, score: PlacementScore) {
    loaded = false;
    const r = applyPlacement(load(), worldId, masteryId, score, localDay(), new Date());
    save(r.state);
    return r;
  },
  setProfile(p: Partial<ProgressionState["profile"]>) {
    const s = load();
    save({ ...s, profile: { ...s.profile, ...p } });
  },
  setWallet(wallet: ProgressionState["wallet"]) {
    save({ ...load(), wallet });
  },
  addProof(id: string, proof: ChainProof) {
    const s = load();
    save({ ...s, proofs: { ...s.proofs, [id]: proof } });
  },
  /** Replaces the whole save (used by backup import). Input is migrated first. */
  replace(next: unknown) {
    save(migrate(next));
  },
  setRoast(roast: RoastLevel) {
    this.setProfile({ roast });
  },
  reset() {
    save(emptyProgression());
  },
};

export const today = localDay;
/** The Daily Rival day: the UTC date, so everyone gets the same puzzle on the same day. */
export const rivalDay = () => new Date().toISOString().slice(0, 10);
