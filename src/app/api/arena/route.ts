import { loadCampaign, loadMission } from "@/lib/campaign/load";
import { arenaMentor, ARENA, seeded } from "@/lib/arena";
import type { ChoiceStep, Mission } from "@/lib/lesson/types";

// GET /api/arena?world=<id>&seed=<text>  →  { questions: ChoiceStep[] }
// A mentor fight's questions: plain multiple-choice questions from that world's lessons, so each fits
// in 10 seconds. Mentor fights are scored on the device (like missions), so the answers come along.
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
  // Lessons often list the right answer first, so the answers are shuffled too.
  const shuffle = <T,>(xs: T[]) => {
    const out = [...xs];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  const questions = pool.slice(0, ARENA.questions).map((q) => ({ ...q, choices: shuffle(q.choices) }));
  if (questions.length < ARENA.questions) return Response.json({ error: "Not enough questions in this world yet." }, { status: 422 });
  return Response.json({ questions });
}
