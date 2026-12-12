import type { Metadata } from "next";
import { Suspense } from "react";
import { PlayLoading } from "@/components/play/PlayLoading";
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

// params are read inside Suspense, so the route's shell stays shared (Next 16 instant navigation;
// docs: node_modules/next/dist/docs/messages/instant-shell-url-data.md).
export default function MissionPage({ params }: Props) {
  return (
    <Suspense fallback={<PlayLoading label="Loading the mission" />}>
      <Mission params={params} />
    </Suspense>
  );
}

async function Mission({ params }: Props) {
  const { world, mission: id } = await params;
  const [campaign, mission] = await Promise.all([loadCampaign(), loadMission(id)]);
  if (!mission || mission.world !== world) notFound();
  return <MissionRoute campaign={campaign} mission={mission} />;
}
