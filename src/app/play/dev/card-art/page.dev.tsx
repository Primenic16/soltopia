// Dev-only contact sheet: every learn card's code-drawn picture with its title, by world.
// Dashed pink = no hand-picked entry in src/content/cardArt.ts (keyword fallback).
import { notFound } from "next/navigation";
import { loadCampaign, loadMission } from "@/lib/campaign/load";
import { CardArt } from "@/components/cardart/CardArt";
import { CARD_ART, PREMIUM_ART } from "@/content/cardArt";

export const metadata = { title: "Card art (dev)" };

// ?world=crypto-basics shows one world; ?flat=1 shows the older flat scenes; ?style=fluent the Fluent 3D variant.
export default async function CardArtSheet({ searchParams }: { searchParams: Promise<{ world?: string; flat?: string; style?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const sp = await searchParams;
  const flat = sp.flat === "1";
  const style = sp.style === "fluent" ? "fluent" : sp.style === "code" ? "code" : undefined;
  const campaign = await loadCampaign();
  const worlds = await Promise.all(
    campaign.worlds.filter((w) => !sp.world || w.id === sp.world).map(async (w) => {
      const ms = await Promise.all([...w.missions, ...(w.mastery ? [w.mastery] : [])].map((m) => loadMission(m.id)));
      const cards = ms.flatMap((m) => (m ? m.steps.flatMap((s) => (s.kind === "card" && s.art && !s.demo ? [{ ...s, art: s.art, mission: m.title }] : [])) : []));
      return { w, cards };
    }),
  );
  const total = worlds.reduce((n, x) => n + x.cards.length, 0);
  const picked = worlds.reduce((n, x) => n + x.cards.filter((c) => CARD_ART[c.art]).length, 0);
  return (
    <div className="play" data-theme="minimal">
      <main className="ca-sheet">
        <h1>Lesson-card art, drawn in code</h1>
        <p>
          {total} cards, {picked} hand-picked, {total - picked} on the keyword fallback (dashed).
        </p>
        {worlds.map(({ w, cards }) => (
          <section key={w.id} data-world={w.id} id={w.id}>
            <h2>
              {w.num}. {w.title} ({cards.length})
            </h2>
            <div className="ca-sheet__grid">
              {cards.map((c) => (
                <figure key={c.art} id={`card-${c.art}`} className={`ca-sheet__item ${CARD_ART[c.art] ? "" : "is-fallback"}`} style={{ margin: 0 }}>
                  <CardArt id={c.art} title={c.title} body={c.body} flat={flat} style={style} />
                  <p>{c.title}</p>
                  <small>
                    {c.art} · {(!flat && PREMIUM_ART[c.art] ? `★ ${PREMIUM_ART[c.art][0]}${PREMIUM_ART[c.art][1]?.v ? ` (${PREMIUM_ART[c.art][1]?.v})` : ""}` : (CARD_ART[c.art]?.[0] ?? "fallback")) as string}
                  </small>
                </figure>
              ))}
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}
