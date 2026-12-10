// Dev-only contact sheet: every learn card's code-drawn picture with its title, by world.
// Dashed pink = no hand-picked entry in src/content/cardArt.ts (keyword fallback).
import { notFound } from "next/navigation";
import { loadCampaign, loadMission } from "@/lib/campaign/load";
import { CardArt } from "@/components/cardart/CardArt";
import { CARD_ART } from "@/content/cardArt";

export const metadata = { title: "Card art (dev)" };

export default async function CardArtSheet() {
  if (process.env.NODE_ENV === "production") notFound();
  const campaign = await loadCampaign();
  const worlds = await Promise.all(
    campaign.worlds.map(async (w) => {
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
                <figure key={c.art} className={`ca-sheet__item ${CARD_ART[c.art] ? "" : "is-fallback"}`} style={{ margin: 0 }}>
                  <CardArt id={c.art} title={c.title} body={c.body} />
                  <p>{c.title}</p>
                  <small>
                    {c.art} · {(CARD_ART[c.art]?.[0] ?? "fallback") as string}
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
