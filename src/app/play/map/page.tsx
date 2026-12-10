import { CampaignMap } from "@/components/play/CampaignMap";
import { loadCampaign } from "@/lib/campaign/load";

export const metadata = { title: "Island map" };

export default async function MapPage() {
  return <CampaignMap campaign={await loadCampaign()} />;
}
