import { test } from "node:test";
import assert from "node:assert/strict";
import { fetchPower, hintCard, powerCoinFor } from "../src/lib/arenaPowers.ts";
import { buildArenaLive, type ArenaLiveData } from "../src/lib/market/arenaLive.ts";
import { ARENA, applyIslanderFight, applyMentorFight, botPowerTurn, islanderAnswers, ISLANDER_BOT } from "../src/lib/arena.ts";
import { emptyTopia } from "../src/lib/topia.ts";
import type { PowerCard } from "../src/content/powers.ts";
import type { ChoiceStep } from "../src/lib/lesson/types.ts";

const now = new Date("2026-12-13T12:00:00Z");
const at = new Date(now.getTime() - 120_000).toISOString();
// Test fixtures only, shaped like CoinGecko responses.
const live: ArenaLiveData = {
  markets: { fetchedAt: at, coins: [
    { id: "bitcoin", name: "Bitcoin", symbol: "btc", mcap: 1800e9, h24: 1.8 },
    { id: "ethereum", name: "Ethereum", symbol: "eth", mcap: 420e9, h24: -2.4 },
    { id: "solana", name: "Solana", symbol: "sol", mcap: 90e9, h24: -3.1 },
    { id: "binancecoin", name: "BNB", symbol: "bnb", mcap: 60e9, h24: 2.2 },
    { id: "dogecoin", name: "Dogecoin", symbol: "doge", mcap: 30e9, h24: 4.0 },
  ] },
  global: { fetchedAt: at, btcDominance: 56.3, fearGreed: { value: 28 } },
  trending: { fetchedAt: at, coins: ["Pudgy Penguins", "Bitway", "Kaspa", "Pons", "Ethena", "Pearl", "Dogecoin"].map((n) => ({ id: n.toLowerCase(), name: n, symbol: n.slice(0, 3) })) },
};
const card = (endpoint: string, names: string[]): PowerCard => ({ kind: "speed", title: "Board", endpoint, fetchedAt: at, list: names.map((n) => ({ label: n, value: "+1.00%" })) });
const CARDS: PowerCard[] = [
  card("/coins/markets", ["Bitcoin", "Ethereum", "Dogecoin"]),
  card("/search/trending", ["Pudgy Penguins", "Bitway", "Kaspa"]),
  card("/global", ["Total market cap"]),
  card("/exchanges", ["Binance", "Coinbase Exchange"]),
  card("/coins/{id}", ["Solana", "Ethereum"]),
  card("/coins/categories", ["Meme"]),
];
const lesson: ChoiceStep = { kind: "choice", id: "l1", phase: "learn", prompt: "Why does Solana have low fees?", choices: [{ id: "a", label: "It processes many transactions in parallel" }, { id: "b", label: "Fees are paid by the government" }], answer: "a", explain: "" };

test("power as a hint never contains an answer option, on any live question", () => {
  let shown = 0;
  for (let w = 1; w <= 6; w++)
    for (const seed of "abcdefgh")
      for (const q of buildArenaLive(live, w, seed, now))
        for (const c of CARDS) {
          const h = hintCard(c, q);
          if (!h) continue;
          shown++;
          const text = JSON.stringify(h).toLowerCase();
          assert.ok(!h.endpoint.includes(q.data!.endpoint), "same endpoint as the question is never shown");
          for (const o of q.choices) {
            const core = o.label.replace(/\s*\([^)]*\)\s*$/, "").toLowerCase();
            if (core.length >= 3 && !["up", "down", "fear", "greed"].includes(core)) assert.ok(!text.includes(core), `${q.id} leaks "${core}"`);
          }
        }
  assert.ok(shown > 0, "safe cards still get through");
});

test("power as a hint: a card naming the right answer of a lesson question is blocked", () => {
  assert.equal(hintCard(card("/coins/{id}", ["It processes many transactions in parallel"]), lesson), null);
  assert.ok(hintCard(card("/coins/{id}", ["Solana", "Rank #5"]), lesson));
});

test("power coin: themed on lesson questions, never the coin a live question asks about", () => {
  assert.equal(powerCoinFor(lesson), "solana");
  for (const seed of "abcdef")
    for (const q of buildArenaLive(live, 6, seed, now)) {
      const coin = powerCoinFor(q);
      assert.notEqual(coin, q.data!.coin);
      const text = ` ${[q.prompt, ...q.choices.map((c) => c.label)].join(" ").toLowerCase().replace(/[^a-z0-9]+/g, " ")} `;
      assert.ok(!text.includes(` ${coin} `), `${q.id} mentions ${coin}`);
    }
});

test("bot power fires at most once, never on the first or last question, and only with a power", () => {
  for (const seed of ["a", "b", "c", "d", "e", "f", "g"]) {
    const k = botPowerTurn(seed, ARENA.powerWindow);
    assert.ok(k >= 1 && k <= ARENA.powerWindow - 2);
    const withPower = islanderAnswers(ISLANDER_BOT[2], seed, ARENA.maxTurns, true);
    assert.equal(withPower.filter((a) => a.power).length, 1);
    assert.ok(withPower[k].power && withPower[k].correct);
    assert.equal(islanderAnswers(ISLANDER_BOT[0], seed, ARENA.maxTurns, false).filter((a) => a.power).length, 0);
  }
});

test("power fetch falls back to null when the API fails (nothing charged, nothing shown)", async () => {
  assert.equal(await fetchPower("trending", "bitcoin", (async () => { throw new Error("offline"); }) as typeof fetch), null);
  assert.equal(await fetchPower("trending", "bitcoin", (async () => new Response(JSON.stringify({ error: "No signal" }), { status: 502 })) as typeof fetch), null);
  const ok = await fetchPower("trending", "bitcoin", (async () => new Response(JSON.stringify(CARDS[1]))) as typeof fetch);
  assert.equal(ok?.title, "Board");
});

test("islander wins pay ARENA.rematchWin and share the daily cap with mentor rematches", () => {
  const day = "2026-12-13";
  let t = emptyTopia();
  // Beat Ellie once (first win), then use 2 of the 3 paid rematch wins on her.
  t = applyMentorFight(t, "crypto-basics", "win", day, now).state;
  t = applyMentorFight(t, "crypto-basics", "win", day, now).state;
  t = applyMentorFight(t, "crypto-basics", "win", day, now).state;
  const first = applyIslanderFight(t, "win", day, now);
  assert.equal(first.award.topia, ARENA.rematchWin);
  const capped = applyIslanderFight(first.state, "win", day, now);
  assert.equal(capped.award.topia, 0);
  assert.ok(capped.award.capped);
  assert.equal(applyIslanderFight(t, "loss", day, now).award.topia, 0);
});
