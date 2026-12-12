import type { Metadata } from "next";
import { Suspense } from "react";
import { PlayLoading } from "@/components/play/PlayLoading";
import { notFound } from "next/navigation";
import { WorldScreen } from "@/components/play/WorldScreen";
import { loadCampaign } from "@/lib/campaign/load";

type Props = { params: Promise<{ world: string }> };

export async function generateStaticParams() {
  return (await loadCampaign()).worlds.map((w) => ({ world: w.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { world } = await params;
  return { title: (await loadCampaign()).worlds.find((w) => w.id === world)?.title };
}

// params are read inside Suspense (see [mission]/page.tsx).
export default function WorldPage({ params }: Props) {
  return (
    <Suspense fallback={<PlayLoading label="Walking over" />}>
      <World params={params} />
    </Suspense>
  );
}

async function World({ params }: Props) {
  const { world } = await params;
  const campaign = await loadCampaign();
  if (!campaign.worlds.some((w) => w.id === world)) notFound();
  return <WorldScreen campaign={campaign} worldId={world} />;
}
