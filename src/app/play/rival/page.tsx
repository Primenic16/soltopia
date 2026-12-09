import { RivalScreen } from "@/components/play/RivalScreen";
import { loadCampaign } from "@/lib/campaign/load";

export const metadata = { title: "Daily Rival" };

export default async function RivalPage() {
  return <RivalScreen campaign={await loadCampaign()} />;
}
