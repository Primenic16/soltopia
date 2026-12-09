import { CampaignMap } from "@/components/play/CampaignMap";
import { loadCampaign } from "@/lib/campaign/load";

export default async function PlayPage() {
  return <CampaignMap campaign={await loadCampaign()} />;
}
