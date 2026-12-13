import { ArenaScreen } from "@/components/play/ArenaScreen";
import { loadCampaign } from "@/lib/campaign/load";

export const metadata = { title: "Arena" };

export default async function ArenaPage() {
  return <ArenaScreen campaign={await loadCampaign()} />;
}
