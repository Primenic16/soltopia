// Every learn card's art key gets a code-drawn scene, and every scene named in the map exists. Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { readContent } from "../src/lib/campaign/readContent.ts";
import { CARD_ART, PREMIUM_ART, cardArtFor } from "../src/content/cardArt.ts";

const SCENE_NAMES = new Set(["icons", "coins", "wallet", "keys", "seed", "network", "chain", "send", "scale", "candles", "trend", "bands", "volume", "gauge", "pie", "stop", "scam", "calendar", "magnifier", "checklist", "bulb", "bank", "contract", "speed", "formula", "gas", "stake", "pieces", "mining", "swap", "shield", "robot", "nft", "airdrop", "meme", "mood", "lever", "journal", "ship", "book", "macd", "shop", "risk", "agreement", "trophy"]);

// Mirrors the keys of PREMIUM in src/components/cardart/premium/index.tsx (the test runner can't load .tsx).
const PREMIUM_NAMES = new Set(["eras", "jobs", "bankLedger", "p2p", "ledgerNet", "lockKey", "coinCloud", "swing", "blocks", "lookup", "nodes", "validators", "wrongSend", "capJar", "mining", "slices", "contract", "machine", "appStack", "gas", "speed", "balance", "stake", "nativeCoins", "tokens", "peg", "priceTag", "supply", "marketCap", "crackSign", "maskTrail", "coaster", "steps", "trophy"]);

async function artCards() {
  const r = await readContent(join(import.meta.dirname, "..", "content", "campaign"));
  if (!r.ok) assert.fail(r.errors.join("\n"));
  return [...r.value.missions.values()].flatMap((m) => m.steps.flatMap((s) => (s.kind === "card" && s.art ? [{ art: s.art, title: s.title, body: s.body }] : [])));
}

test("every learn card with an art slot resolves to a scene", async () => {
  const cards = await artCards();
  assert.ok(cards.length > 0);
  for (const c of cards) {
    const [scene] = cardArtFor(c.art, c.title, c.body);
    assert.ok(SCENE_NAMES.has(scene), `${c.art} -> unknown scene ${scene}`);
  }
});

test("the hand-picked map only names real scenes and real cards", async () => {
  const keys = new Set((await artCards()).map((c) => c.art));
  for (const [k, [scene]] of Object.entries(CARD_ART)) {
    assert.ok(SCENE_NAMES.has(scene), `${k} -> unknown scene ${scene}`);
    assert.ok(keys.has(k), `${k} is not a card in content/campaign`);
  }
});

test("the keyword fallback never leaves a card blank", () => {
  assert.ok(cardArtFor("zz.new.card1", "Something brand new", "")[0]);
  assert.equal(cardArtFor("zz.new.card2", "Your seed phrase", "")[0], "seed");
});

test("every learn card is hand-picked (no card relies on the keyword fallback)", async () => {
  const missing = (await artCards()).filter((c) => !CARD_ART[c.art]).map((c) => c.art);
  assert.deepEqual(missing, []);
});

test("premium scenes: real names, real cards, every World 1 card has a picked scene", async () => {
  const cards = await artCards();
  const keys = new Set(cards.map((c) => c.art));
  for (const [k, [scene]] of Object.entries(PREMIUM_ART)) {
    assert.ok(PREMIUM_NAMES.has(scene), `${k} -> unknown premium scene ${scene}`);
    assert.ok(keys.has(k), `${k} is not a card in content/campaign`);
  }
  // World 1 started fully premium; the "Sollie guides you" pass (2026-12-11) added 26 cards and
  // there aren't enough premium scenes under the twice-per-world cap, so new cards may use a
  // hand-picked code scene instead. Every World 1 card still needs one or the other.
  const w1 = cards.filter((c) => c.art.startsWith("cb.") && !PREMIUM_ART[c.art] && !CARD_ART[c.art]).map((c) => c.art);
  assert.deepEqual(w1, []);
});

test("premium scenes: no scene type more than twice in one world", () => {
  const count = new Map<string, number>();
  for (const [k, [scene]] of Object.entries(PREMIUM_ART)) {
    const key = `${k.split(".")[0]}:${scene}`;
    count.set(key, (count.get(key) ?? 0) + 1);
  }
  const over = [...count].filter(([, n]) => n > 2);
  assert.deepEqual(over, []);
});
