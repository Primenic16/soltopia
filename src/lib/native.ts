"use client";
// Native touches for the store app (Capacitor). Every function is a no-op on the website,
// so the web build behaves exactly as before. Plugins load lazily, only inside the app.
import { Capacitor } from "@capacitor/core";

export const isNative = (): boolean => Capacitor.isNativePlatform();

type Buzz = "tap" | "select" | "correct" | "wrong" | "data" | "clear" | "levelup";

/** A light buzz to go with each game sound (works even when sound is muted). */
export function haptic(kind: Buzz) {
  if (!isNative()) return;
  void import("@capacitor/haptics").then(({ Haptics, ImpactStyle, NotificationType }) => {
    if (kind === "tap" || kind === "select") return Haptics.impact({ style: ImpactStyle.Light });
    if (kind === "data") return Haptics.impact({ style: ImpactStyle.Medium });
    if (kind === "wrong") return Haptics.notification({ type: NotificationType.Warning });
    return Haptics.notification({ type: NotificationType.Success });
  }).catch(() => {});
}

let started = false;
/** Once, at app start: status bar, hand-off from the native splash, Android back button. */
export async function initNative() {
  if (started || !isNative()) return;
  started = true;
  document.documentElement.classList.add("is-native", `is-${Capacitor.getPlatform()}`);
  const [{ StatusBar, Style }, { SplashScreen }, { App }] = await Promise.all([
    import("@capacitor/status-bar"),
    import("@capacitor/splash-screen"),
    import("@capacitor/app"),
  ]);
  // Status bar icons and the strip under them follow the colour on screen (purple splash, lilac game, dark Rival card).
  let last = "";
  const follow = () => {
    const rgb = colourUnderStatusBar();
    const dark = rgb ? luminance(rgb) < 0.45 : false;
    const key = `${rgb?.join(",")}|${dark}`;
    if (key === last) return;
    last = key;
    if (rgb) document.documentElement.style.setProperty("--native-bar", `rgb(${rgb.join(" ")} / 0.82)`);
    void StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light }).catch(() => {});
  };
  follow();
  setInterval(follow, 400);
  window.addEventListener("scroll", follow, { passive: true, capture: true });
  // The web splash (logo 67 building itself) is already on screen under the native one: fade across.
  await SplashScreen.hide({ fadeOutDuration: 250 }).catch(() => {});
  // Android back: go back in the game, and leave the app from the first screen.
  await App.addListener("backButton", ({ canGoBack }) => {
    if (canGoBack) window.history.back();
    else void App.minimizeApp();
  });
}

type RGB = [number, number, number];

/** The first solid colour (or a gradient's first stop) under the middle of the status bar. */
function colourUnderStatusBar(): RGB | null {
  // Just under the top edge: what the status bar sits on. (Pseudo-elements like the strip itself aren't hit.)
  const stack = document.elementsFromPoint(window.innerWidth / 2, 8);
  for (const el of [...stack, document.body, document.documentElement]) {
    const cs = getComputedStyle(el);
    const solid = parseColour(cs.backgroundColor);
    if (solid && solid[3] > 0.5) return [solid[0], solid[1], solid[2]];
    const stop = cs.backgroundImage.match(/(rgba?\([^)]+\)|#[0-9a-f]{3,8})/i);
    if (stop) {
      const c = parseColour(stop[1]);
      if (c && c[3] > 0.5) return [c[0], c[1], c[2]];
    }
  }
  return null;
}

function parseColour(s: string): [number, number, number, number] | null {
  const m = s.match(/rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?/);
  if (m) {
    const a = m[4] === undefined ? 1 : m[4].endsWith("%") ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
    return [+m[1], +m[2], +m[3], a];
  }
  const h = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (h) {
    const x = h[1].length === 3 ? h[1].split("").map((c) => c + c).join("") : h[1];
    return [parseInt(x.slice(0, 2), 16), parseInt(x.slice(2, 4), 16), parseInt(x.slice(4, 6), 16), 1];
  }
  return null;
}

const luminance = ([r, g, b]: RGB) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

const REMINDER_KEY = "soltopia.rivalReminder";
const REMINDER_ID = 1601;

/**
 * Daily Rival reminder, asked for only after the player has finished a Rival (so the OS permission
 * prompt makes sense). One local notification a day at 18:00 on this device; nothing leaves the phone.
 */
export async function offerRivalReminder() {
  if (!isNative() || localStorage.getItem(REMINDER_KEY)) return;
  const { LocalNotifications } = await import("@capacitor/local-notifications");
  const perm = await LocalNotifications.requestPermissions().catch(() => ({ display: "denied" as const }));
  localStorage.setItem(REMINDER_KEY, perm.display === "granted" ? "on" : "declined");
  if (perm.display !== "granted") return;
  await LocalNotifications.schedule({
    notifications: [
      {
        id: REMINDER_ID,
        title: "Your Daily Rival is ready",
        body: "A new rival round is waiting on Soltopia. Practice only, no real money.",
        schedule: { on: { hour: 18, minute: 0 } }, // inexact on purpose: no exact-alarm permission (Play policy)
      },
    ],
  }).catch(() => {});
}
