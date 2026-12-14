"use client";
// Night mode (owner 2026-12-14: "a toggle for night is cool too"). A dark theme across the app in the Arena's
// deep-night palette. It follows the device's dark/light setting until the player picks one; the pick is saved.
// The attribute goes on <html> before first paint (nightScript), so a night player never sees a light flash.
const KEY = "soltopia.night";
const listeners = new Set<() => void>();

const deviceDark = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches;

/** The saved pick ("on" | "off"), or null when following the device. */
export function nightPick(): "on" | "off" | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === "on" || v === "off" ? v : null;
  } catch {
    return null;
  }
}

export const isNight = () => {
  const p = nightPick();
  return p ? p === "on" : !!deviceDark();
};

function apply() {
  if (typeof document === "undefined") return;
  const on = isNight();
  document.documentElement.toggleAttribute("data-night", on);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", on ? "#0d0728" : "#F7F2FF");
  for (const l of listeners) l();
}

export function setNight(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    /* storage off: still switch for this visit */
  }
  apply();
}

let wired = false;
/** Calls `l` when night mode changes (the player's pick or the device's setting). Returns the unsubscribe. */
export function onNightChange(l: () => void): () => void {
  listeners.add(l);
  if (!wired && typeof window !== "undefined") {
    wired = true;
    window.matchMedia?.("(prefers-color-scheme: dark)").addEventListener?.("change", () => nightPick() === null && apply());
  }
  return () => listeners.delete(l);
}

/** Runs before first paint (in <head>). */
export const nightScript = `try{var n=localStorage.getItem("${KEY}");if(n==="on"||(n!=="off"&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.setAttribute("data-night","")}catch(e){}`;
