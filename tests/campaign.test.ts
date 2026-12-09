// Campaign structure tests: unlocks at full size (6 worlds × 10 missions + mastery)
// and the content validator. Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyMissionResult, emptyProgression, type ProgressionState } from "../src/lib/progression.ts";
import { computeUnlocks, missionAfter } from "../src/lib/campaign/unlocks.ts";
import { buildIndex, parseMission, parseWorld } from "../src/lib/campaign/validate.ts";
import type { CampaignIndex, MissionSummary } from "../src/lib/campaign/types.ts";

const sum = (world: string, id: string, num: number, kind: "story" | "mastery" = "story"): MissionSummary => ({ id, world, kind, num, title: id, goal: "g", questions: 3, live: 1 });

function bigCampaign(): CampaignIndex {
  return {
    title: "T",
    worlds: Array.from({ length: 6 }, (_, w) => ({
      id: `w${w + 1}`,
      num: w + 1,
      status: "live" as const,
      title: `World ${w + 1}`,
      blurb: "b",
      art: {},
      missions: Array.from({ length: 10 }, (_, m) => sum(`w${w + 1}`, `w${w + 1}-m${m + 1}`, m + 1)),
      mastery: sum(`w${w + 1}`, `w${w + 1}-mastery`, 11, "mastery"),
    })),
  };
}

const clear = (p: ProgressionState, id: string) => applyMissionResult(p, { missionId: id, stars: 3, conquered: true }, new Date(), "2026-12-09").state;

test("full campaign: 66 missions unlock strictly in order, world by world", () => {
  const c = bigCampaign();
  let p = emptyProgression();
  let u = computeUnlocks(c, p);
  assert.equal(u.worlds.w1, "open");
  assert.equal(u.worlds.w2, "locked");
  assert.equal(u.missions["w1-m1"], "open");
  assert.equal(u.missions["w1-m2"], "locked");
  assert.equal(u.missions["w1-mastery"], "locked");

  let played = 0;
  while ((u = computeUnlocks(c, p)).next) {
    const n = u.next!;
    const open = Object.entries(u.missions).filter(([, s]) => s === "open");
    assert.equal(open.length, 1, `exactly one mission open at a time (at ${n.id})`);
    assert.equal(missionAfter(c, n.id)?.id ?? null, played === 65 ? null : missionAfter(c, n.id)!.id);
    p = clear(p, n.id);
    played++;
  }
  assert.equal(played, 66);
  assert.ok(Object.values(u.worlds).every((s) => s === "complete"));
  assert.equal(p.ledger.fragments.length, 66, "one fragment per mission, never twice");
});

test("mastery gates the next world; planned worlds never open and are skipped over", () => {
  const c = bigCampaign();
  c.worlds[2].status = "planned";
  let p = emptyProgression();
  for (const m of c.worlds[0].missions) p = clear(p, m.id);
  let u = computeUnlocks(c, p);
  assert.equal(u.missions["w1-mastery"], "open");
  assert.equal(u.worlds.w2, "locked", "story missions alone don't open the next world");
  p = clear(p, "w1-mastery");
  for (const m of c.worlds[1].missions) p = clear(p, m.id);
  p = clear(p, "w2-mastery");
  u = computeUnlocks(c, p);
  assert.equal(u.worlds.w2, "complete");
  assert.equal(u.worlds.w3, "coming-soon");
  assert.equal(u.worlds.w4, "open", "a planned world doesn't block the live world after it");
  assert.equal(u.next?.world, "w4");
  assert.equal(u.worlds.w5, "locked");
});

test("progress survives content growing (new missions appended later)", () => {
  const c = bigCampaign();
  let p = emptyProgression();
  for (const m of c.worlds[0].missions) p = clear(p, m.id);
  c.worlds[0].missions.push(sum("w1", "w1-m11", 11));
  const u = computeUnlocks(c, p);
  assert.equal(u.missions["w1-m11"], "open", "the new mission is next");
  assert.equal(u.missions["w1-mastery"], "locked", "mastery waits for it");
  assert.equal(u.missions["w1-m3"], "done");
});

const okMission = {
  id: "x-01",
  kind: "story",
  title: "T",
  goal: "G",
  steps: [
    { kind: "card", id: "c", phase: "learn", title: "t", body: "b" },
    { kind: "choice", id: "q", phase: "practise", prompt: "p", choices: [{ id: "a", label: "A" }, { id: "b", label: "B" }], answer: "a", explain: "e" },
  ],
};

test("validator accepts a good mission and normalises candles", () => {
  const m = structuredClone(okMission) as Record<string, unknown> & { steps: unknown[] };
  m.steps.push({ kind: "chart-pick", id: "cp", phase: "practise", prompt: "p", explain: "e", answer: 1, chart: { illustration: true, candles: [[1, 2, 0.5, 1.5], [1.5, 3, 1, 2.5]] } });
  const r = parseMission(m, "x.json", "w");
  assert.ok(r.ok, JSON.stringify(!r.ok && r.errors));
  const cp = r.value.steps[2];
  assert.equal(cp.kind === "chart-pick" && cp.chart.candles[1].h, 3);
  assert.equal(r.value.world, "w");
});

test("validator catches authoring mistakes with readable errors", () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const bad = (patch: (m: any) => void) => {
    const m = structuredClone(okMission) as any;
    patch(m);
    const r = parseMission(m, "x.json", "w");
    assert.ok(!r.ok);
    return r.errors.join(" | ");
  };
  assert.match(bad((m) => (m.steps[1].answer = "z")), /answer" must be one of the choice ids/);
  assert.match(bad((m) => (m.steps[1].phase = "quiz")), /phase/);
  assert.match(bad((m) => m.steps.push({ ...m.steps[1] })), /used twice/);
  assert.match(bad((m) => (m.steps[1].chart = { illustration: false, candles: [[1, 2, 0, 1]] })), /illustration": true/);
  assert.match(bad((m) => (m.steps[1].data = { provider: "CoinGecko" })), /can't claim to be market data/);
  assert.match(bad((m) => (m.steps[1].chart = { illustration: true, candles: [[5, 4, 1, 2]] })), /impossible/);
  assert.match(bad((m) => m.steps.push({ kind: "live", id: "l", phase: "conquer", challenge: "moon-shot", title: "t", intro: "i" })), /challenge/);
  assert.match(bad((m) => (m.steps = [m.steps[0]])), /at least one question/);
});

test("index build catches missing, misfiled and unlisted missions", () => {
  const w = parseWorld({ id: "w", status: "live", title: "W", blurb: "b", missions: ["x-01", "x-02"], mastery: null }, "w.json", "w");
  assert.ok(w.ok);
  const m = parseMission(okMission, "x.json", "w");
  const stray = parseMission({ ...okMission, id: "x-09" }, "x9.json", "w");
  assert.ok(m.ok && stray.ok);
  const r = buildIndex({ version: 1, title: "T", worlds: ["w"] }, new Map([["w", w.value]]), new Map([["x-01", m.value], ["x-09", stray.value]]));
  assert.ok(!r.ok);
  const all = r.errors.join(" | ");
  assert.match(all, /x-02\.json is missing/);
  assert.match(all, /x-09\.json is not listed/);
});

test("worlds can't take the ids of app screens", () => {
  const r = parseWorld({ id: "rival", status: "live", title: "W", blurb: "b", missions: ["x"], mastery: null }, "w.json", "rival");
  assert.ok(!r.ok && /reserved/.test(r.errors.join()));
});

// ---------- curriculum v2: planned worlds don't block, skip tests ----------
import { applyPlacement, canTakePlacement, emptyProgression as fresh, PLACEMENT_PASS } from "../src/lib/progression.ts";
import { readContent } from "../src/lib/campaign/readContent.ts";
import { join } from "node:path";
const loadReal = async () => {
  const r = await readContent(join(import.meta.dirname, "..", "content", "campaign"));
  if (!r.ok) throw new Error(r.errors.join("; "));
  return r.value.index;
};

test("World 1 is Crypto Basics; the six worlds open in order, a planned world doesn't block", async () => {
  const c = await loadReal();
  assert.deepEqual(c.worlds.map((w) => w.id), ["crypto-basics", "wallets-safety", "market-fundamentals", "reading-charts", "risk-strategy", "solana-onchain"]);
  let u = computeUnlocks(c, fresh());
  assert.equal(u.worlds["crypto-basics"], "open");
  assert.equal(u.next?.id, "cb-01-money");
  assert.equal(u.worlds["wallets-safety"], "locked");
  const p = applyPlacement(fresh(), "crypto-basics", "cb-mastery", { correct: 5, total: 5, conquered: true, stars: 3 }, "2026-12-09", new Date()).state;
  u = computeUnlocks(c, p);
  assert.equal(u.worlds["wallets-safety"], "open");
  assert.equal(u.worlds["market-fundamentals"], "locked");
  assert.equal(u.next?.id, "ws-01-wallet");
  // A world with no content yet shows as coming soon and doesn't block the one after it.
  const planned = { ...c, worlds: c.worlds.map((w) => (w.id === "wallets-safety" ? { ...w, status: "planned" as const, missions: [], mastery: null } : w)) };
  u = computeUnlocks(planned as typeof c, p);
  assert.equal(u.worlds["wallets-safety"], "coming-soon");
  assert.equal(u.worlds["market-fundamentals"], "open");
});

test("skip test: pass completes the world, keeps missions open, pays mastery once", async () => {
  const c = await loadReal();
  const W = "crypto-basics", M = "cb-mastery";
  const day = "2026-12-09", now = new Date("2026-12-09T10:00:00Z");
  const fail = applyPlacement(fresh(), W, M, { correct: 3, total: 5, conquered: true, stars: 1 }, day, now);
  assert.equal(fail.passed, false);
  assert.equal(fail.state.xp, 0);
  assert.equal(canTakePlacement(fail.state, W, day), false, "one try a day");
  assert.equal(canTakePlacement(fail.state, W, "2026-12-10"), true);
  const noLive = applyPlacement(fresh(), W, M, { correct: 5, total: 5, conquered: false, stars: 3 }, day, now);
  assert.equal(noLive.passed, false, "the real-data step is required");

  const pass = applyPlacement(fail.state, W, M, { correct: 4, total: 5, conquered: true, stars: 2 }, "2026-12-10", now);
  assert.ok(4 / 5 >= PLACEMENT_PASS && pass.passed);
  assert.ok(pass.state.xp > 0);
  const u = computeUnlocks(c, pass.state);
  assert.equal(u.worlds[W], "complete");
  for (const m of c.worlds[0].missions) assert.equal(u.missions[m.id], "open");
  assert.notEqual(u.next?.world, W, "Continue skips a placed-out world");
  const again = applyPlacement(pass.state, W, M, { correct: 5, total: 5, conquered: true, stars: 3 }, "2026-12-11", now);
  assert.equal(again.state.xp, pass.state.xp, "no double pay");
});

test("a world added in front doesn't lock out progress players already have", async () => {
  const c = await loadReal();
  let p = fresh();
  p = applyMissionResult(p, { missionId: "mf-01-supply-demand", stars: 3, conquered: true }, new Date(), "2026-12-08").state;
  const u = computeUnlocks(c, p);
  assert.equal(u.worlds["crypto-basics"], "open");
  assert.equal(u.worlds["market-fundamentals"], "open");
  assert.equal(u.missions["mf-02-candlesticks"], "open");
  assert.equal(u.next?.id, "cb-01-money", "Continue still points at the first unfinished world");
});
