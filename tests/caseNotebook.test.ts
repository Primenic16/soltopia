// Sollie's case notebook (components/play/CaseNotebook.tsx): one page per villain, the Council hidden until the summit.
import { test } from "node:test";
import assert from "node:assert/strict";
import { LAIR_VILLAINS, VILLAINS } from "../src/content/villains.ts";
import { villainOpen } from "../src/lib/arena.ts";
import { readTopia } from "../src/lib/topia.ts";

const topia = (villains: string[]) => readTopia({ balance: 0, earned: 0, chests: [], owned: [], freezes: 0, arena: { wins: 0, losses: 0, draws: 0, gear: [], villains } });

test("eight cases: six lairs, the Syndicate, then the Masked Council last", () => {
  assert.equal(LAIR_VILLAINS.length, 6);
  assert.equal(VILLAINS.length, 8);
  assert.deepEqual(VILLAINS.filter((v) => v.kind !== "lair").map((v) => v.id), ["syndicate", "mastermind"]);
});

test("the Masked Council's page stays hidden until the Syndicate is caught", () => {
  const six = LAIR_VILLAINS.map((v) => v.id);
  assert.equal(villainOpen(topia(six), "mastermind"), false);
  assert.equal(villainOpen(topia([...six, "syndicate"]), "mastermind"), true);
});
