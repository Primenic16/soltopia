// Pure rules for reloading a tab after a new deploy. Kept apart from the component so they can be tested.

/** Errors that mean the page asked for a JS or CSS chunk that the live deploy no longer has. */
export function isChunkError(message: string | undefined | null): boolean {
  if (!message) return false;
  return /ChunkLoadError|Loading (CSS )?chunk [\w-]+ failed|Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(message);
}

/** A failed <script>/<link> load from the build's own asset folder. */
export function isStaleAsset(url: string | undefined | null): boolean {
  return !!url && /\/_next\/static\//.test(url);
}

/** At most one automatic reload per `windowMs`, so a broken deploy can't trap the tab in a loop. */
export function mayReload(lastReloadAt: number | null, now: number, windowMs = 30_000): boolean {
  return lastReloadAt === null || !Number.isFinite(lastReloadAt) || now - lastReloadAt > windowMs;
}

/** Pages where an instant reload loses nothing (no mission or run in progress). */
export function isIdlePage(pathname: string): boolean {
  return pathname === "/" || pathname === "/play" || pathname === "/play/";
}
