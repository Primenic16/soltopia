// Checks content files and turns them into engine types. Pure (no fs), so the
// same checks run in the app loader, in `npm run content:check` and in tests.
// Every error names the file and the step, so content authors can fix it alone.
import type { Candle } from "../market/candles.ts";
import { isQuestion, LIVE_CHALLENGE_IDS, LIVE_FOCUS, type LiveChallengeId, type Mission, type Phase, type Step } from "../lesson/types.ts";
import type { CampaignFile, CampaignIndex, MissionSummary, WorldFile, WorldSummary } from "./types.ts";

export type Result<T> = { ok: true; value: T } | { ok: false; errors: string[] };

const ID = /^[a-z0-9][a-z0-9-]{0,63}$/;
/** /play/<these> are app screens, so no world may use them as its id. */
export const RESERVED_WORLD_IDS = ["rival", "sollie", "api"];
const PHASES: Phase[] = ["learn", "practise", "conquer"];
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;

/** Authored candles are [open, high, low, close]; also accepts {o,h,l,c}. */
function parseCandles(raw: unknown, where: string, errs: string[]): Candle[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    errs.push(`${where}: candles must be a non-empty list of [open, high, low, close]`);
    return [];
  }
  return raw.map((r, i) => {
    const [o, h, l, c] = Array.isArray(r) ? r : isObj(r) ? [r.o, r.h, r.l, r.c] : [];
    const nums = [o, h, l, c].every((n) => typeof n === "number" && Number.isFinite(n));
    if (!nums) errs.push(`${where}: candle ${i + 1} must be four numbers [open, high, low, close]`);
    else if ((h as number) < Math.max(o as number, c as number) || (l as number) > Math.min(o as number, c as number))
      errs.push(`${where}: candle ${i + 1} is impossible (high must be ≥ open/close, low ≤ open/close)`);
    return { t: i, o: o as number, h: h as number, l: l as number, c: c as number };
  });
}

function parseStep(raw: unknown, where: string, errs: string[]): Step | null {
  if (!isObj(raw)) {
    errs.push(`${where}: must be an object`);
    return null;
  }
  const at = `${where} (${String(raw.id ?? "no id")})`;
  if (!str(raw.id)) errs.push(`${where}: missing "id"`);
  if (!PHASES.includes(raw.phase as Phase)) errs.push(`${at}: "phase" must be learn, practise or conquer`);
  if ("data" in raw) errs.push(`${at}: "data" is set by the server for live questions only; authored content can't claim to be market data`);

  switch (raw.kind) {
    case "card": {
      if (!str(raw.title) || !str(raw.body)) errs.push(`${at}: a card needs "title" and "body"`);
      if (raw.why !== undefined && !str(raw.why)) errs.push(`${at}: "why" must be a non-empty text`);
      if (raw.say !== undefined && !str(raw.say)) errs.push(`${at}: "say" must be a non-empty text`);
      if (raw.who !== undefined && !(["mentor", "sollie", "arnold"].includes(raw.who as string) && str(raw.say))) errs.push(`${at}: "who" must be mentor, sollie or arnold, and needs a "say"`);
      let demo;
      if (raw.demo !== undefined) {
        if (!isObj(raw.demo) || raw.demo.illustration !== true) errs.push(`${at}: "demo" must have "illustration": true`);
        else demo = { illustration: true as const, labels: raw.demo.labels === true, candles: parseCandles(raw.demo.candles, at, errs) };
      }
      let links;
      if (raw.links !== undefined) {
        if (!Array.isArray(raw.links) || raw.links.length === 0) errs.push(`${at}: "links" must be a non-empty list`);
        else
          links = raw.links.map((l, i) => {
            const ok = isObj(l) && str(l.name) && str(l.note) && typeof l.url === "string" && /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(l.url);
            if (!ok) errs.push(`${at}: links[${i}] needs "name", "note" and an https "url"`);
            return ok ? { name: l.name as string, url: l.url as string, note: l.note as string } : null;
          }).filter((l): l is { name: string; url: string; note: string } => l !== null);
      }
      let ask;
      if (raw.ask !== undefined) {
        const a = raw.ask;
        const opts = isObj(a) && Array.isArray(a.options) ? a.options : [];
        const ok = isObj(a) && str(a.prompt) && opts.length >= 2 && opts.length <= 4 && opts.every((o) => isObj(o) && str(o.label) && str(o.reply) && (o.skipTest === undefined || typeof o.skipTest === "boolean"));
        if (!ok) errs.push(`${at}: "ask" needs a "prompt" and 2 to 4 "options", each with "label" and "reply" (and optional "skipTest": true)`);
        else ask = { prompt: a.prompt as string, options: opts.map((o) => { const x = o as Record<string, unknown>; return { label: x.label as string, reply: x.reply as string, ...(x.skipTest === true ? { skipTest: true } : {}) }; }) };
      }
      let tv;
      if (raw.tv !== undefined) {
        const t = raw.tv;
        const ok = isObj(t) && typeof t.src === "string" && /^\/history\/[a-z0-9-]+\.(jpg|png|webp)$/.test(t.src) && str(t.alt) && str(t.credit) && typeof t.sourceUrl === "string" && /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(t.sourceUrl) && (t.caption === undefined || str(t.caption));
        if (!ok) errs.push(`${at}: "tv" needs "src" (/history/<name>.jpg|png|webp), "alt", "credit" and an https "sourceUrl"`);
        else tv = { src: t.src as string, alt: t.alt as string, credit: t.credit as string, sourceUrl: t.sourceUrl as string, ...(str(t.caption) ? { caption: t.caption as string } : {}) };
      }
      return { kind: "card", id: raw.id as string, phase: raw.phase as Phase, title: raw.title as string, body: raw.body as string, ...(str(raw.why) ? { why: raw.why } : {}), ...(str(raw.say) ? { say: raw.say } : {}), ...(raw.who === "sollie" || raw.who === "arnold" ? { who: raw.who } : {}), ...(str(raw.art) ? { art: raw.art } : {}), ...(demo ? { demo } : {}), ...(links ? { links } : {}), ...(ask ? { ask } : {}), ...(tv ? { tv } : {}) };
    }
    case "choice":
    case "chart-pick": {
      if (!str(raw.prompt)) errs.push(`${at}: missing "prompt"`);
      if (!str(raw.explain)) errs.push(`${at}: missing "explain" (shown after every answer)`);
      let chart;
      if (raw.chart !== undefined || raw.kind === "chart-pick") {
        if (!isObj(raw.chart)) errs.push(`${at}: missing "chart"`);
        else {
          if (raw.chart.illustration !== true) errs.push(`${at}: authored charts must have "illustration": true (real charts come from live steps)`);
          const candles = parseCandles(raw.chart.candles, at, errs);
          const hl = raw.chart.highlight;
          if (hl !== undefined && (!Number.isInteger(hl) || (hl as number) < 0 || (hl as number) >= candles.length)) errs.push(`${at}: "highlight" must be a candle index from 0 to ${candles.length - 1}`);
          chart = { illustration: true, candles, ...(hl !== undefined ? { highlight: hl as number } : {}) };
        }
      }
      if (raw.kind === "choice") {
        const choices = Array.isArray(raw.choices) ? raw.choices : [];
        const ids = choices.map((c) => (isObj(c) ? c.id : undefined));
        if (choices.length < 2 || choices.length > 5) errs.push(`${at}: needs 2 to 5 "choices"`);
        if (!choices.every((c) => isObj(c) && str(c.id) && str(c.label))) errs.push(`${at}: every choice needs "id" and "label"`);
        if (new Set(ids).size !== ids.length) errs.push(`${at}: choice ids must be unique`);
        if (!ids.includes(raw.answer)) errs.push(`${at}: "answer" must be one of the choice ids (${ids.join(", ")})`);
        return { kind: "choice", id: raw.id as string, phase: raw.phase as Phase, prompt: raw.prompt as string, choices: choices as { id: string; label: string }[], answer: raw.answer as string, explain: raw.explain as string, ...(chart ? { chart } : {}) };
      }
      const n = chart?.candles.length ?? 0;
      if (!Number.isInteger(raw.answer) || (raw.answer as number) < 0 || (raw.answer as number) >= n) errs.push(`${at}: "answer" must be the index of a candle, 0 to ${n - 1} (0 is the leftmost)`);
      return { kind: "chart-pick", id: raw.id as string, phase: raw.phase as Phase, prompt: raw.prompt as string, chart: chart!, answer: raw.answer as number, explain: raw.explain as string };
    }
    case "match":
    case "order":
    case "fill": {
      if (!str(raw.prompt)) errs.push(`${at}: missing "prompt"`);
      if (!str(raw.explain)) errs.push(`${at}: missing "explain" (shown after every answer)`);
      const base = { id: raw.id as string, phase: raw.phase as Phase, prompt: raw.prompt as string, explain: raw.explain as string };
      if (raw.kind === "match") {
        const pairs = Array.isArray(raw.pairs) ? raw.pairs : [];
        if (pairs.length < 2 || pairs.length > 5) errs.push(`${at}: a match needs 2 to 5 "pairs"`);
        if (!pairs.every((p) => isObj(p) && str(p.left) && str(p.right))) errs.push(`${at}: every pair needs "left" and "right"`);
        const lefts = pairs.map((p) => (isObj(p) ? p.left : ""));
        if (new Set(lefts).size !== lefts.length) errs.push(`${at}: the left-hand items must all be different`);
        const rights = pairs.map((p) => (isObj(p) ? p.right : ""));
        if (new Set(rights).size !== rights.length) errs.push(`${at}: the right-hand items must all be different`);
        return { kind: "match", ...base, pairs: pairs as { left: string; right: string }[] };
      }
      if (raw.kind === "order") {
        const items = Array.isArray(raw.items) ? raw.items : [];
        if (items.length < 3 || items.length > 6 || !items.every(str)) errs.push(`${at}: "items" must be 3 to 6 texts, in the right order`);
        if (new Set(items).size !== items.length) errs.push(`${at}: order items must all be different`);
        const ends = Array.isArray(raw.ends) && raw.ends.length === 2 && raw.ends.every(str) ? (raw.ends as [string, string]) : undefined;
        return { kind: "order", ...base, items: items as string[], ...(ends ? { ends } : {}) };
      }
      const text = str(raw.text) ? (raw.text as string) : "";
      const blanks = text.split("___").length - 1;
      const options = Array.isArray(raw.options) ? raw.options : [];
      const answer = Array.isArray(raw.answer) ? raw.answer : [];
      if (blanks < 1 || blanks > 3) errs.push(`${at}: "text" needs 1 to 3 blanks written as ___`);
      if (!options.every(str) || options.length < 2 || options.length > 8) errs.push(`${at}: "options" must be 2 to 8 words`);
      if (answer.length !== blanks || !answer.every((a) => options.includes(a))) errs.push(`${at}: "answer" must list one option per blank, in order`);
      if (new Set(answer).size !== answer.length) errs.push(`${at}: each option can fill only one blank; use different words`);
      if (new Set(options).size !== options.length) errs.push(`${at}: "options" must all be different`);
      return { kind: "fill", ...base, text, options: options as string[], answer: answer as string[] };
    }
    case "live": {
      if (!LIVE_CHALLENGE_IDS.includes(raw.challenge as never)) errs.push(`${at}: "challenge" must be one of ${LIVE_CHALLENGE_IDS.join(", ")}`);
      if (raw.phase !== "conquer") errs.push(`${at}: live steps belong to the "conquer" phase`);
      if (!str(raw.title) || !str(raw.intro)) errs.push(`${at}: a live step needs "title" and "intro"`);
      const allowed = LIVE_FOCUS[raw.challenge as LiveChallengeId];
      if (raw.focus !== undefined && !(typeof raw.focus === "string" && allowed?.includes(raw.focus))) errs.push(`${at}: "focus" for ${raw.challenge} must be one of ${allowed?.join(", ") ?? "(none: this challenge takes no focus)"}`);
      return { kind: "live", id: raw.id as string, phase: "conquer", challenge: raw.challenge as never, title: raw.title as string, intro: raw.intro as string, ...(typeof raw.focus === "string" ? { focus: raw.focus } : {}) };
    }
    default:
      errs.push(`${at}: "kind" must be card, choice, chart-pick, match, order, fill or live`);
      return null;
  }
}

export function parseMission(raw: unknown, file: string, world: string): Result<Mission> {
  const errs: string[] = [];
  if (!isObj(raw)) return { ok: false, errors: [`${file}: not a JSON object`] };
  if (!str(raw.id) || !ID.test(raw.id)) errs.push(`${file}: "id" must be lowercase letters, digits and dashes`);
  if (raw.kind !== "story" && raw.kind !== "mastery") errs.push(`${file}: "kind" must be "story" or "mastery"`);
  if (!str(raw.title) || !str(raw.goal)) errs.push(`${file}: needs "title" and "goal"`);
  const rawSteps = Array.isArray(raw.steps) ? raw.steps : [];
  if (rawSteps.length === 0) errs.push(`${file}: "steps" must be a non-empty list`);
  const steps = rawSteps.map((s, i) => parseStep(s, `${file} step ${i + 1}`, errs)).filter((s): s is Step => s !== null);
  const ids = steps.map((s) => s.id);
  const dup = ids.find((id, i) => ids.indexOf(id) !== i);
  if (dup) errs.push(`${file}: step id "${dup}" is used twice`);
  if (!steps.some((s) => isQuestion(s) || s.kind === "live")) errs.push(`${file}: a mission needs at least one question or live step`);
  if (errs.length) return { ok: false, errors: errs };
  return { ok: true, value: { id: raw.id as string, world, kind: raw.kind as Mission["kind"], title: raw.title as string, goal: raw.goal as string, steps } };
}

export function parseCampaign(raw: unknown, file: string): Result<CampaignFile> {
  if (!isObj(raw) || raw.version !== 1 || !str(raw.title) || !Array.isArray(raw.worlds) || !raw.worlds.every(str))
    return { ok: false, errors: [`${file}: needs "version": 1, "title" and a "worlds" list of world ids`] };
  const list = raw.worlds as string[];
  const dup = list.find((w, i) => list.indexOf(w) !== i);
  if (dup) return { ok: false, errors: [`${file}: world "${dup}" is listed twice`] };
  return { ok: true, value: raw as CampaignFile };
}

export function parseWorld(raw: unknown, file: string, folderId: string): Result<WorldFile> {
  const errs: string[] = [];
  if (!isObj(raw)) return { ok: false, errors: [`${file}: not a JSON object`] };
  if (raw.id !== folderId) errs.push(`${file}: "id" must match its folder name "${folderId}"`);
  if (RESERVED_WORLD_IDS.includes(folderId)) errs.push(`${file}: "${folderId}" is reserved for an app screen; pick another world id`);
  if (raw.status !== "live" && raw.status !== "planned") errs.push(`${file}: "status" must be "live" or "planned"`);
  if (!str(raw.title) || !str(raw.blurb)) errs.push(`${file}: needs "title" and "blurb"`);
  if (!Array.isArray(raw.missions) || !raw.missions.every(str)) errs.push(`${file}: "missions" must be a list of mission ids, in play order`);
  if (raw.mastery !== null && !str(raw.mastery)) errs.push(`${file}: "mastery" must be a mission id or null`);
  if (raw.status === "live" && Array.isArray(raw.missions) && raw.missions.length === 0) errs.push(`${file}: a live world needs at least one mission`);
  return errs.length ? { ok: false, errors: errs } : { ok: true, value: raw as WorldFile };
}

const summarize = (m: Mission, num: number): MissionSummary => ({
  id: m.id,
  world: m.world,
  kind: m.kind,
  num,
  title: m.title,
  goal: m.goal,
  questions: m.steps.filter(isQuestion).length,
  live: m.steps.filter((s) => s.kind === "live").length,
});

/** Joins parsed files into the campaign index and checks every cross-reference. */
export function buildIndex(campaign: CampaignFile, worlds: Map<string, WorldFile>, missions: Map<string, Mission>): Result<CampaignIndex> {
  const errs: string[] = [];
  const used = new Map<string, string>();
  const out: WorldSummary[] = [];

  campaign.worlds.forEach((wid, wi) => {
    const w = worlds.get(wid);
    if (!w) return void errs.push(`campaign.json lists world "${wid}" but worlds/${wid}/world.json is missing`);
    const ref = (id: string, kind: Mission["kind"]): Mission | null => {
      const m = missions.get(id);
      if (!m) return errs.push(`worlds/${wid}/world.json lists "${id}" but worlds/${wid}/missions/${id}.json is missing`), null;
      if (m.world !== wid) return errs.push(`mission "${id}" is listed in ${wid} but its file is in ${m.world}`), null;
      if (m.kind !== kind) return errs.push(`mission "${id}" has kind "${m.kind}" but is listed as ${kind === "mastery" ? "the mastery challenge" : "a story mission"}`), null;
      if (used.has(id)) return errs.push(`mission "${id}" is listed twice (${used.get(id)} and ${wid})`), null;
      used.set(id, wid);
      return m;
    };
    const story = w.missions.map((id) => ref(id, "story")).filter((m): m is Mission => m !== null);
    const mastery = w.mastery ? ref(w.mastery, "mastery") : null;
    out.push({
      id: w.id,
      num: wi + 1,
      status: w.status,
      title: w.title,
      blurb: w.blurb,
      art: w.art ?? {},
      missions: story.map((m, i) => summarize(m, i + 1)),
      mastery: mastery ? summarize(mastery, story.length + 1) : null,
    });
  });
  for (const [id, m] of missions) if (!used.has(id)) errs.push(`worlds/${m.world}/missions/${id}.json is not listed in its world.json (add it to "missions" or "mastery")`);
  return errs.length ? { ok: false, errors: errs } : { ok: true, value: { title: campaign.title, worlds: out } };
}
