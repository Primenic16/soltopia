"use client";
// Browser storage for progression (localStorage). One key, versioned.
// Kept separate from the pure rules so a server database can replace it later.
import { useSyncExternalStore } from "react";
import {
  applyMissionResult,
  emptyProgression,
  migrate,
  type MissionResult,
  type ProgressionState,
  type RoastLevel,
} from "./progression";

const KEY = "soltopia.progression.v2";
const SERVER: ProgressionState = emptyProgression();

let cache: ProgressionState = SERVER;
let loaded = false;
const listeners = new Set<() => void>();

function load(): ProgressionState {
  if (loaded) return cache;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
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

const localDay = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD

export const progression = {
  /** Re-reads storage first so a stale tab cannot double-pay. */
  complete(result: MissionResult) {
    loaded = false;
    const { state, award } = applyMissionResult(load(), result, new Date(), localDay());
    save(state);
    return award;
  },
  setProfile(p: Partial<ProgressionState["profile"]>) {
    const s = load();
    save({ ...s, profile: { ...s.profile, ...p } });
  },
  setRoast(roast: RoastLevel) {
    this.setProfile({ roast });
  },
  reset() {
    save(emptyProgression());
  },
};

export const today = localDay;
