import type { Metadata } from "next";
import { Suspense } from "react";
import { PlayLoading } from "@/components/play/PlayLoading";
import { notFound } from "next/navigation";
import { PlacementRoute } from "@/components/play/PlacementRoute";
import { loadCampaign, loadMission } from "@/lib/campaign/load";

type Props = { params: Promise<{ world: string }> };

export async function generateStaticParams() {
  return (await loadCampaign()).worlds.filter((w) => w.status === "live" && w.mastery).map((w) => ({ world: w.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { world } = await params;
  const w = (await loadCampaign()).worlds.find((x) => x.id === world);
  return { title: w ? `Skip test: ${w.title}` : "Skip test" };
}

// params are read inside Suspense (see [mission]/page.tsx).
export default function PlacementPage({ params }: Props) {
  return (
    <Suspense fallback={<PlayLoading label="Loading the skip test" />}>
      <Placement params={params} />
    </Suspense>
  );
}

async function Placement({ params }: Props) {
  const { world } = await params;
  const campaign = await loadCampaign();
  const w = campaign.worlds.find((x) => x.id === world);
  if (!w || w.status !== "live" || !w.mastery) notFound();
  const mastery = await loadMission(w.mastery.id);
  if (!mastery) notFound();
  return <PlacementRoute campaign={campaign} worldId={w.id} mastery={mastery} />;
}
