import { CastScreen } from "@/components/play/CastScreen";
import { loadCampaign } from "@/lib/campaign/load";

export const metadata = { title: "Meet the cast" };

export default async function CastPage() {
  return <CastScreen campaign={await loadCampaign()} />;
}
