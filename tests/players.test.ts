import { test } from "node:test";
import assert from "node:assert/strict";
import { PLAYERS, STARTERS, TIER_PRICE, charKey, charOf, charPrice, milestoneMet, ownsChar, playerChar } from "../src/content/players.ts";

test("roster: 21 characters (19 + the two earned rivals), unique ids, two free starters (Rachel female, Alex male)", () => {
  assert.equal(PLAYERS.length, 21);
  assert.equal(new Set(PLAYERS.map((c) => c.id)).size, 21);
  assert.deepEqual(STARTERS.map((c) => [c.id, c.base]).sort(), [["alex", "male"], ["sam", "female"]]);
});

test("prices: 5 at 500, 5 at 1,000, 7 at 2,500 (owner 2026-12-13, with coin-linked stats)", () => {
  assert.deepEqual(TIER_PRICE, { 0: 0, 1: 500, 2: 1000, 3: 2500 });
  const by = (n: number) => PLAYERS.filter((c) => charPrice(c) === n).map((c) => c.id).sort();
  assert.deepEqual(by(500), ["diego", "finn", "hana", "leila", "mateo"]);
  assert.deepEqual(by(1000), ["aiko", "kofi", "mei", "noah", "priya"]);
  assert.deepEqual(by(2500), ["amara", "jaylen", "jun", "rico", "sofia", "tane", "valentina"]);
});

test("ownership: starters free, bought ones by ledger key, milestones unlock Finn, Kofi and Rico", () => {
  const finn = playerChar("finn")!, kofi = playerChar("kofi")!, rico = playerChar("rico")!, sam = playerChar("sam")!;
  assert.equal(ownsChar([], sam, null), true);
  assert.equal(ownsChar([], finn, null), false);
  assert.equal(ownsChar([charKey("finn")], finn, null), true);
  assert.equal(ownsChar([], finn, { worldsDone: [1], rivalWins: 0 }), true);
  assert.equal(ownsChar([], kofi, { worldsDone: [1, 2, 3], rivalWins: 0 }), false);
  assert.equal(ownsChar([], kofi, { worldsDone: [4], rivalWins: 0 }), true);
  assert.equal(milestoneMet(rico.milestone, { worldsDone: [], rivalWins: 9 }), false);
  assert.equal(ownsChar([], rico, { worldsDone: [], rivalWins: 10 }), true);
});

test("Dario and Nathalie: locked until the Masked Council falls, then both free; never sold", async () => {
  const { SOLD } = await import("../src/content/players.ts");
  const { CHAR_COINS, STAT_COIN_IDS } = await import("../src/content/charCoins.ts");
  const { POWERS } = await import("../src/content/powers.ts");
  const { MOVES } = await import("../src/lib/battleMoves.ts");
  const before = { worldsDone: [1, 2, 3, 4, 5, 6], rivalWins: 50, councilBeaten: false };
  const after = { ...before, councilBeaten: true };
  for (const id of ["dario", "nathalie"]) {
    const c = playerChar(id)!;
    assert.ok(c.earned, id);
    assert.equal(charPrice(c), 0, `${id} has no price`);
    assert.ok(!SOLD.includes(c), `${id} is not in the shop`);
    assert.equal(ownsChar([], c, null), false);
    assert.equal(ownsChar([], c, before), false, `${id} locked before the Council`);
    assert.equal(ownsChar([], c, after), true, `${id} free after the Council`);
    assert.ok(CHAR_COINS[id] && !CHAR_COINS[id].stable && STAT_COIN_IDS.includes(CHAR_COINS[id].id));
    assert.ok(POWERS[id] && MOVES[id], `${id} has a power and a move`);
  }
  assert.equal(playerChar("dario")!.base, "male");
  assert.equal(playerChar("nathalie")!.base, "female");
});

test("charOf: saved character, else the starter that matches the base", () => {
  assert.equal(charOf({ base: "female", character: "jun" }).id, "jun");
  assert.equal(charOf({ base: "female" }).id, "sam");
  assert.equal(charOf({ base: "male", character: "nobody" }).id, "alex");
});

test("creator retired: old saves keep progress and $TOPIA, bought clothes are refunded, the look maps to a starter", async () => {
  const { migrate } = await import("../src/lib/progression.ts");
  const { ALL_OUTFITS } = await import("../src/content/outfits.ts");
  const { charOf } = await import("../src/content/players.ts");
  const item = ALL_OUTFITS.find((i) => i.price > 0)!;
  const old = {
    version: 3,
    xp: 430,
    missions: { "cb-01-money": { stars: 3, conquered: false, completions: 1, firstCompletedAt: "2026-12-11T05:08:44.990Z", lastCompletedAt: "2026-12-11T05:08:44.990Z" } },
    profile: { name: "Nic", onboarded: true, look: { base: "male", build: "broad", hair: "shoulder_locs", hairColor: "brown" } },
    topia: { balance: 40, earned: 300, chests: [], owned: [`clothes:${item.id}`, "clothes:island_shirt", "player:finn"], freezes: 1 },
  };
  const s = migrate(old);
  assert.equal(s.xp, 430);
  assert.ok(s.missions["cb-01-money"]);
  const t = s.topia!;
  assert.equal(t.balance, 40 + item.price + 60);
  assert.deepEqual(t.owned, ["player:finn"]);
  assert.equal(t.freezes, 1);
  // Runs once: migrating again pays nothing more.
  assert.equal(migrate(JSON.parse(JSON.stringify(s))).topia!.balance, t.balance);
  assert.equal(charOf(s.profile.look!).id, "alex");
  assert.equal(charOf({ base: "female" } as never).id, "sam");
});

test("Arena back views: only QC-passed ones, each with its file (all 19 shop characters since 2f35539a)", async () => {
  const { existsSync } = await import("node:fs");
  const { BACK_READY, PLAYERS, charBackArt, charArt } = await import("../src/content/players.ts");
  // Dario and Nathalie have no back view yet: they fall back to their front art.
  assert.equal(BACK_READY.size, PLAYERS.filter((c) => !c.earned).length);
  for (const c of PLAYERS) assert.ok(existsSync(`public${charArt(c)}`), charArt(c));
  for (const c of PLAYERS) {
    const art = charBackArt(c);
    if (art) assert.ok(existsSync(`public${art}`), art);
  }
});

test("Arena HP rises with the character's tier, and starters match the mentors", async () => {
  const { PLAYERS, TIER_HP, charHp } = await import("../src/content/players.ts");
  const { ARENA, hpLeft } = await import("../src/lib/arena.ts");
  assert.equal(TIER_HP[0], ARENA.hp);
  assert.ok(TIER_HP[0] < TIER_HP[1] && TIER_HP[1] < TIER_HP[2] && TIER_HP[2] < TIER_HP[3]);
  for (const c of PLAYERS) assert.equal(charHp(c), TIER_HP[c.tier]);
  assert.equal(hpLeft(500, TIER_HP[3]), TIER_HP[3] - 500);
  assert.equal(hpLeft(500), ARENA.hp - 500);
});
