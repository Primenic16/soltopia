import { loadMission } from "@/lib/campaign/load";
import { pickQuest } from "@/lib/quest";
import type { Mission } from "@/lib/lesson/types";

// POST /api/quest { day: "YYYY-MM-DD", cleared: ["cb-01-money", ...] }
// Today's Daily Quest: 8–10 questions mixed from the missions the player has cleared.

const ID_RE = /^[a-z0-9-]{1,64}$/;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { day?: unknown; cleared?: unknown } | null;
  const day = typeof body?.day === "string" && DAY_RE.test(body.day) ? body.day : null;
  const cleared = Array.isArray(body?.cleared) ? body.cleared.filter((x): x is string => typeof x === "string" && ID_RE.test(x)).slice(0, 200) : null;
  if (!day || !cleared) return Response.json({ error: "Send day (YYYY-MM-DD) and cleared (mission ids)." }, { status: 400 });
  const missions = (await Promise.all(cleared.map((id) => loadMission(id)))).filter((m): m is Mission => m !== null);
  const picks = pickQuest(missions, new Set(cleared), day);
  return Response.json({
    day,
    steps: picks.map((p) => p.step),
    from: [...new Set(picks.map((p) => p.missionId))],
    worlds: [...new Set(picks.map((p) => p.world))],
  });
}
