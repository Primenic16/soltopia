import { loadCampaign, loadMission } from "@/lib/campaign/load";
import { arenaMentor, ARENA, ARENA_MENTORS, seeded } from "@/lib/arena";
import { buildArenaLive } from "@/lib/market/arenaLive";
import { arenaLiveData } from "@/lib/market/data";
import { arrangeSteps } from "@/lib/lesson/arrange";
import type { ChoiceStep, Mission } from "@/lib/lesson/types";
import { villain } from "@/content/villains";
import { VILLAIN_QUESTIONS, VILLAIN_QUESTIONS_PER_FIGHT } from "@/content/villainQuestions";

// GET /api/arena?world=<id>&seed=<text>  →  { questions: ChoiceStep[] }
// GET /api/arena?villain=<id>&seed=<text>: a Rug Mountain fight (docs/STORY.md). A lair uses its world's lessons,
// the summit mixes all six worlds. Each villain's own scam-topic questions (content/villains/<id>.json) go in:
// 3 per lair, 4 at the summit, with fewer live questions (2, then 1) so the world's lessons still count.
// Satoshi's fight is his set only (Bitcoin's history), with no live data.
// A mentor fight's questions: plain multiple-choice questions from that world's lessons, so each fits
// in 10 seconds, plus 2 or 3 live ones built here from CoinGecko data fetched in the last 15 minutes
// (owner 2026-12-13). If the data is stale or a call fails, the fight is all lesson questions.
// Mentor fights are scored on the device (like missions), so the answers come along.
const SEED = /^[a-z0-9-]{1,40}$/;

export async function GET(req: Request) {
  const url = new URL(req.url);
  const v = villain(url.searchParams.get("villain"));
  const world = v ? (v.world ?? (v.kind === "summit" ? ARENA_MENTORS[ARENA_MENTORS.length - 1].world : ARENA_MENTORS[0].world)) : (url.searchParams.get("world") ?? "");
  const seed = url.searchParams.get("seed") ?? "";
  if ((url.searchParams.has("villain") && !v) || !arenaMentor(world) || !SEED.test(seed)) return Response.json({ error: "Unknown opponent." }, { status: 400 });
  const campaign = await loadCampaign();
  // The summit draws from every world.
  const worlds = v?.kind === "summit" ? campaign.worlds.filter((x) => arenaMentor(x.id)) : campaign.worlds.filter((x) => x.id === world);
  if (!worlds.length) return Response.json({ error: "Unknown world." }, { status: 404 });
  const ids = worlds.flatMap((w) => [...w.missions, ...(w.mastery ? [w.mastery] : [])]).map((m) => m.id);
  const missions = (await Promise.all(ids.map((id) => loadMission(id)))).filter((m): m is Mission => m !== null);
  const pool = missions.flatMap((m) =>
    m.steps
      .filter((s): s is ChoiceStep => s.kind === "choice" && !s.data && !s.chart && !s.table && !s.visual && s.choices.length >= 2 && s.prompt.length <= 220)
      .map((s) => ({ ...s, id: `${m.id}:${s.id}` })),
  );
  const rand = seeded(`${world}|${seed}`);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  // Satoshi's fight is about Bitcoin's history: no live market questions.
  const liveCap = v ? { lair: 2, summit: 1, epilogue: 0 }[v.kind] : 3;
  const live = liveCap === 0 ? [] : (await liveQuestions(world, seed)).slice(0, liveCap);
  // The villain's own scam-topic questions, a seeded pick from their set (content/villains/<id>.json).
  const set = v ? [...VILLAIN_QUESTIONS[v.id]] : [];
  for (let i = set.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [set[i], set[j]] = [set[j], set[i]];
  }
  const tag = (q: ChoiceStep) => ({ ...q, id: `villain:${v!.id}:${q.id}` });
  const per = v ? VILLAIN_QUESTIONS_PER_FIGHT[v.kind] : 0;
  const own = set.slice(0, per).map(tag);
  // A fight goes on until one side is at 0 HP (no question cap), so up to ARENA.batch questions go out and the
  // client repeats them if it needs more. The first seven mix the villain's picks with the world's lessons, as
  // before; after that the rest of the villain's set and the lessons follow. Satoshi's fight stays his set only.
  const fill = ARENA.minQuestions - own.length;
  const head = shuffleWith([...own, ...(v?.kind === "epilogue" ? [] : pool.slice(0, Math.max(0, fill)))], rand);
  const tail = v?.kind === "epilogue" ? set.slice(per).map(tag) : shuffleWith([...set.slice(per).map(tag), ...pool.slice(Math.max(0, fill))], rand);
  const mixed = [...head, ...tail].slice(0, ARENA.batch - live.length);
  // Live questions go in at seeded places within the first seven, never first (the first question sets the scene).
  for (const q of live) mixed.splice(1 + Math.floor(rand() * Math.min(mixed.length, ARENA.minQuestions - 1)), 0, q);
  // Lessons often list the right answer first: reorder the answers the same way missions do
  // (lib/lesson/arrange.ts rotates the right answer through the slots).
  const questions = arrangeSteps(mixed, `arena|${v?.id ?? world}|${seed}`) as ChoiceStep[];
  if (questions.length < ARENA.minQuestions) return Response.json({ error: "Not enough questions in this world yet." }, { status: 422 });
  return Response.json({ questions });
}

function shuffleWith<T>(xs: T[], rand: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Live questions for this fight, or none if CoinGecko is slow (over 3 s), failing or stale. */
async function liveQuestions(world: string, seed: string): Promise<ChoiceStep[]> {
  const num = ARENA_MENTORS.findIndex((m) => m.world === world) + 1;
  try {
    const data = await Promise.race([arenaLiveData(), new Promise<null>((r) => setTimeout(() => r(null), 3000))]);
    return buildArenaLive(data, num, seed, new Date());
  } catch {
    return [];
  }
}
