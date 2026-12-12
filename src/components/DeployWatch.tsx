"use client";
// Reloads an open tab once a newer deploy is live (owner, 2026-12-12), so a tab left open across deploys
// never asks for JS or CSS chunks that are gone. Progress lives in localStorage, so a reload is safe; we
// still never reload in the middle of a mission: only on Home, or at the next page change.
// Next's own deploymentId check (next.config.ts) also hard-reloads on a mismatched client navigation;
// this covers the rest: tabs sitting idle, back/forward, and chunk-load errors.
// Website only: the store app (Capacitor) ships its assets in the APK, so this is skipped there.
import { useEffect } from "react";
import { BUILD_ID } from "@/lib/deploy/buildId";
import { isChunkError, isIdlePage, isStaleAsset, mayReload } from "@/lib/deploy/stale";

const RELOAD_KEY = "soltopia.deployReloadAt";
const CHECK_EVERY_MS = 5 * 60_000;

function inStoreApp(): boolean {
  if (process.env.NEXT_PUBLIC_API_BASE) return true; // only the mobile build sets this
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return !!cap?.isNativePlatform?.();
}

function reloadOnce(to?: string) {
  let last: number | null = null;
  try {
    last = Number(sessionStorage.getItem(RELOAD_KEY)) || null;
  } catch {}
  if (!mayReload(last, Date.now())) return false;
  try {
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {}
  if (to) window.location.assign(to);
  else window.location.reload();
  return true;
}

export function DeployWatch() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || BUILD_ID === "dev" || inStoreApp()) return;
    let stale = false;

    const markStale = () => {
      if (stale) return;
      stale = true;
      if (document.visibilityState === "visible" && isIdlePage(window.location.pathname)) reloadOnce();
    };
    const check = async () => {
      if (stale) return;
      try {
        const r = await fetch("/api/version", { cache: "no-store" });
        if (!r.ok) return;
        const { id } = (await r.json()) as { id?: string };
        if (id && id !== BUILD_ID) markStale();
      } catch {
        // Offline or the server is restarting: try again later.
      }
    };

    // Next page change after a new deploy: a full page load instead of a client navigation.
    const onClick = (e: MouseEvent) => {
      if (!stale || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download") || a.origin !== window.location.origin) return;
      if (reloadOnce(a.href)) e.preventDefault();
    };
    const onPop = () => {
      if (stale) reloadOnce();
    };
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      if (stale && isIdlePage(window.location.pathname)) reloadOnce();
      else void check();
    };
    // A chunk that no longer exists: reload once (guarded), whatever the page.
    const onError = (e: Event) => {
      const t = e.target as (HTMLScriptElement & HTMLLinkElement) | null;
      const assetUrl = t && t !== (window as unknown) ? t.src || t.href : null;
      if (isStaleAsset(assetUrl) || isChunkError((e as ErrorEvent).message) || isChunkError((e as ErrorEvent).error?.name)) reloadOnce();
    };
    const onRejection = (e: PromiseRejectionEvent) => {
      const r = e.reason as { name?: string; message?: string } | undefined;
      if (isChunkError(r?.name) || isChunkError(r?.message) || isChunkError(String(e.reason ?? ""))) reloadOnce();
    };

    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPop);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("error", onError, true);
    window.addEventListener("unhandledrejection", onRejection);
    const timer = window.setInterval(check, CHECK_EVERY_MS);
    void check();
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPop);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("error", onError, true);
      window.removeEventListener("unhandledrejection", onRejection);
      window.clearInterval(timer);
    };
  }, []);
  return null;
}
