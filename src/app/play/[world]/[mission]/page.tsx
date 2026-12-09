import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MissionRoute } from "@/components/play/MissionRoute";
import { loadCampaign, loadMission } from "@/lib/campaign/load";

type Props = { params: Promise<{ world: string; mission: string }> };

export async function generateStaticParams() {
  return (await loadCampaign()).worlds.flatMap((w) =>
    [...w.missions, ...(w.mastery ? [w.mastery] : [])].map((m) => ({ world: w.id, mission: m.id })),
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { mission } = await params;
  return { title: (await loadMission(mission))?.title };
}

export default async function MissionPage({ params }: Props) {
  const { world, mission: id } = await params;
  const [campaign, mission] = await Promise.all([loadCampaign(), loadMission(id)]);
  if (!mission || mission.world !== world) notFound();
  return <MissionRoute campaign={campaign} mission={mission} />;
}
