import { TabScreen } from "@/components/play/TabScreen";
import { loadCampaign } from "@/lib/campaign/load";

export const metadata = { title: "Daily Rival" };

export default async function RivalPage() {
  return <TabScreen campaign={await loadCampaign()} tab="rival" title="Daily Rival" />;
}
