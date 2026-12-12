import { BUILD_ID } from "@/lib/deploy/buildId";

// GET /api/version: the id of the deploy that is live right now. Open tabs compare it with the id baked
// into their page (src/components/DeployWatch.tsx) and reload when a newer deploy has gone live.
export async function GET() {
  return Response.json({ id: BUILD_ID }, { headers: { "Cache-Control": "no-store, max-age=0" } });
}
