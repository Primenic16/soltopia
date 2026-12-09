import type { Metadata } from "next";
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

export default async function PlacementPage({ params }: Props) {
  const { world } = await params;
  const campaign = await loadCampaign();
  const w = campaign.worlds.find((x) => x.id === world);
  if (!w || w.status !== "live" || !w.mastery) notFound();
  const mastery = await loadMission(w.mastery.id);
  if (!mastery) notFound();
  return <PlacementRoute campaign={campaign} worldId={w.id} mastery={mastery} />;
}
