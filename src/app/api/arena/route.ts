import { loadCampaign, loadMission } from "@/lib/campaign/load";
import { arenaMentor, ARENA, ARENA_MENTORS, seeded } from "@/lib/arena";
import { buildArenaLive } from "@/lib/market/arenaLive";
import { arenaLiveData } from "@/lib/market/data";
import { arrangeSteps } from "@/lib/lesson/arrange";
import type { ChoiceStep, Mission } from "@/lib/lesson/types";

// GET /api/arena?world=<id>&seed=<text>  →  { questions: ChoiceStep[] }
// A mentor fight's questions: plain multiple-choice questions from that world's lessons, so each fits
// in 10 seconds, plus 2 or 3 live ones built here from CoinGecko data fetched in the last 15 minutes
// (owner 2026-12-13). If the data is stale or a call fails, the fight is all lesson questions.
// Mentor fights are scored on the device (like missions), so the answers come along.
const SEED = /^[a-z0-9-]{1,40}$/;

export async function GET(req: Request) {
  const url = new URL(req.url);
  const world = url.searchParams.get("world") ?? "";
  const seed = url.searchParams.get("seed") ?? "";
  if (!arenaMentor(world) || !SEED.test(seed)) return Response.json({ error: "Unknown mentor." }, { status: 400 });
  const w = (await loadCampaign()).worlds.find((x) => x.id === world);
  if (!w) return Response.json({ error: "Unknown world." }, { status: 404 });
  const ids = [...w.missions, ...(w.mastery ? [w.mastery] : [])].map((m) => m.id);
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
  const live = await liveQuestions(world, seed);
  const mixed = pool.slice(0, ARENA.questions - live.length);
  // Live questions go in at seeded places, never first (the first question sets the scene).
  for (const q of live) mixed.splice(1 + Math.floor(rand() * mixed.length), 0, q);
  // Lessons often list the right answer first: reorder the answers the same way missions do
  // (lib/lesson/arrange.ts rotates the right answer through the slots).
  const questions = arrangeSteps(mixed, `arena|${world}|${seed}`) as ChoiceStep[];
  if (questions.length < ARENA.questions) return Response.json({ error: "Not enough questions in this world yet." }, { status: 422 });
  return Response.json({ questions });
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
