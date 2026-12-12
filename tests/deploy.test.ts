import { test } from "node:test";
import assert from "node:assert/strict";
import { isChunkError, isIdlePage, isStaleAsset, mayReload } from "../src/lib/deploy/stale.ts";

test("chunk-load errors from Chrome, Firefox, Safari and webpack/turbopack are recognised", () => {
  for (const m of [
    "ChunkLoadError",
    "Loading chunk 123 failed.",
    "Loading CSS chunk app-layout failed",
    "Failed to fetch dynamically imported module: https://x/_next/static/chunks/a.js",
    "Importing a module script failed.",
    "error loading dynamically imported module",
  ])
    assert.ok(isChunkError(m), m);
  for (const m of ["TypeError: x is undefined", "Failed to fetch", "", null, undefined]) assert.equal(isChunkError(m as string), false, String(m));
});

test("only the build's own assets count as stale", () => {
  assert.ok(isStaleAsset("https://soltopia.app/_next/static/chunks/abc.js?dpl=b1"));
  assert.equal(isStaleAsset("https://soltopia.app/art/flat/ui/lock.webp"), false);
  assert.equal(isStaleAsset("https://api.coingecko.com/x.js"), false);
});

test("at most one automatic reload every 30 s, so a broken deploy can't loop", () => {
  assert.ok(mayReload(null, 1_000_000));
  assert.equal(mayReload(1_000_000, 1_010_000), false);
  assert.ok(mayReload(1_000_000, 1_031_000));
  assert.ok(mayReload(Number.NaN, 5));
});

test("instant reloads only on Home, never mid-mission", () => {
  assert.ok(isIdlePage("/play"));
  assert.ok(isIdlePage("/"));
  assert.equal(isIdlePage("/play/crypto-basics/cb-01-money"), false);
  assert.equal(isIdlePage("/play/rival"), false);
});
