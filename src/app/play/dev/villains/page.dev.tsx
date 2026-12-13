import { notFound } from "next/navigation";
import { VILLAINS } from "@/content/villains";
import { VillainShadow } from "@/components/play/VillainShadow";

export const metadata = { title: "Villain stand-ins (dev)" };

// Dev-only: every villain stand-in at full size, to review the drawings side by side.
export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 16, padding: 16, background: "#2a1a55", minHeight: "100vh" }}>
      {VILLAINS.map((v) => (
        <figure key={v.id} style={{ margin: 0, textAlign: "center", color: "#fff", font: "600 13px system-ui" }}>
          <div style={{ height: 220, display: "grid", placeItems: "end center", background: "radial-gradient(circle at 50% 35%, #7a54d0, #2a1a55)", borderRadius: 16 }}>
            <VillainShadow id={v.id} label={v.name} className="villain-sil" />
          </div>
          <figcaption style={{ marginTop: 6 }}>{v.name}</figcaption>
        </figure>
      ))}
      <figure style={{ margin: 0, textAlign: "center", color: "#fff", font: "600 13px system-ui" }}>
        <div style={{ height: 220, display: "grid", placeItems: "end center", background: "#120a26", borderRadius: 16 }}>
          <VillainShadow label="Raider (intro)" className="villain-sil" />
        </div>
        <figcaption style={{ marginTop: 6 }}>Raider (intro)</figcaption>
      </figure>
    </main>
  );
}
