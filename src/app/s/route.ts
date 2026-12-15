import { loadCampaign } from "@/lib/campaign/load";
import { ACHIEVEMENTS } from "@/content/achievements";
import { asset } from "@/content/assets";
import { MENTORS } from "@/content/mentors";
import { charArt, playerChar } from "@/content/players";
import { LAIRS_READY, VILLAIN_ART_READY, lairArt, villain, villainArt } from "@/content/villains";

// GET /s?m=<moment>&n=<name>&ref=<code>: the link inside a moment's X post (owner 2026-12-14).
// It gives X a preview card (title + the moment's art) and sends people on to /play with the referral code.
// The title is built here from the moment key, never taken from the link, so nobody can make our domain's
// preview say something else; only the player name comes from the link, cleaned and escaped.
// The player's own share card is a PNG made in their browser (lib/shareCard.ts) and is attached to the post;
// it can't be this page's og:image without hosting it. A .ts route: the store app's static export leaves it out.

const DESC = "A free game that teaches crypto with Sollie the dodo. Game money only.";
const REF = /^[a-z0-9]{4,12}$/;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
/** Letters, numbers, spaces and a few marks; 24 characters at most. */
const cleanName = (n: string | null) => (n ?? "").replace(/[^\p{L}\p{N} ._'-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 24);

type Preview = { title: string; desc: string; image: string | null };

async function describe(key: string, who: string): Promise<Preview | null> {
  const [kind, a, b] = key.split(":");
  const campaign = await loadCampaign();
  const worldArt = (id: string) => (campaign.worlds.some((w) => w.id === id) ? `/art/flat/worlds/${id}.webp` : null);
  switch (kind) {
    case "mission": {
      for (const w of campaign.worlds) {
        const m = w.missions.find((x) => x.id === a);
        if (m) return { title: `${who} cleared "${m.title}" on Soltopia`, desc: `${w.title}, mission ${m.num}. ${DESC}`, image: worldArt(w.id) };
      }
      return null;
    }
    case "world": {
      const w = campaign.worlds.find((x) => x.id === a);
      return w ? { title: `${who} mastered World ${w.num}, ${w.title}, on Soltopia`, desc: DESC, image: worldArt(w.id) } : null;
    }
    case "badge": {
      const d = ACHIEVEMENTS.find((x) => x.id === a);
      return d ? { title: `${who} earned the "${d.title}" badge on Soltopia`, desc: `${d.description} ${DESC}`, image: asset(d.art).file ?? null } : null;
    }
    case "streak": {
      const n = Number(a);
      return Number.isInteger(n) && n > 0 && n < 10000 ? { title: `${who}: ${n} days in a row on Soltopia`, desc: DESC, image: asset("sollie.levelup").file ?? null } : null;
    }
    case "islander": {
      const c = playerChar(a);
      return c ? { title: `${c.name} joined ${who === "A player" ? "a player" : who}'s crew on Soltopia`, desc: DESC, image: charArt(c) } : null;
    }
    case "arena": {
      if (a === "mentor") {
        const m = MENTORS[b];
        return m ? { title: `${who} beat ${m.name} in the Soltopia Arena`, desc: DESC, image: worldArt(b) } : null;
      }
      if (a === "islander") {
        const c = playerChar(b);
        return c ? { title: `${who} beat ${c.name} in the Soltopia Arena`, desc: DESC, image: charArt(c) } : null;
      }
      if (a === "villain") {
        const v = villain(b);
        if (!v) return null;
        const image = LAIRS_READY.includes(v.id) ? lairArt(v.id) : VILLAIN_ART_READY[v.id]?.includes("ready") ? villainArt(v.id, "ready") : null;
        return { title: `${who} caught ${v.name} in the Soltopia Arena`, desc: DESC, image };
      }
      return null;
    }
    default:
      return null;
  }
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim().replace(/\/+$/, "") || url.origin;
  const ref = url.searchParams.get("ref") ?? "";
  const play = `/play${REF.test(ref) ? `?ref=${ref}` : ""}`;
  const who = cleanName(url.searchParams.get("n")) || "A player";
  const p = (await describe((url.searchParams.get("m") ?? "").slice(0, 80), who).catch(() => null)) ?? { title: "Soltopia", desc: DESC, image: null };
  const img = p.image ? `${site}${p.image}` : null;
  const meta = [
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="Soltopia">`,
    `<meta property="og:title" content="${esc(p.title)}">`,
    `<meta property="og:description" content="${esc(p.desc)}">`,
    `<meta property="og:url" content="${esc(site + url.pathname + url.search)}">`,
    `<meta name="twitter:card" content="${img ? "summary_large_image" : "summary"}">`,
    `<meta name="twitter:title" content="${esc(p.title)}">`,
    `<meta name="twitter:description" content="${esc(p.desc)}">`,
    ...(img ? [`<meta property="og:image" content="${esc(img)}">`, `<meta name="twitter:image" content="${esc(img)}">`] : []),
  ].join("\n");
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<title>${esc(p.title)}</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
${meta}
<meta http-equiv="refresh" content="0;url=${esc(play)}">
</head><body style="font-family:system-ui,sans-serif;background:#efe3ff;color:#6b23c9;display:grid;place-items:center;min-height:100vh;margin:0">
<p><a href="${esc(play)}" style="color:#6b23c9;font-weight:800">Play Soltopia</a></p>
<script>location.replace(${JSON.stringify(play)})</script>
</body></html>`;
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=300" } });
}
