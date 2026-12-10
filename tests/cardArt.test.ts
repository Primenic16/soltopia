// Every learn card's art key gets a code-drawn scene, and every scene named in the map exists. Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { readContent } from "../src/lib/campaign/readContent.ts";
import { CARD_ART, cardArtFor } from "../src/content/cardArt.ts";

const SCENE_NAMES = new Set(["icons", "coins", "wallet", "keys", "seed", "network", "chain", "send", "scale", "candles", "trend", "bands", "volume", "gauge", "pie", "stop", "scam", "calendar", "magnifier", "checklist", "bulb", "bank", "contract", "speed", "formula", "gas", "stake", "pieces", "mining", "swap", "shield", "robot", "nft", "airdrop", "meme", "mood", "lever", "journal", "ship", "book", "macd", "shop", "risk", "agreement", "trophy"]);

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
