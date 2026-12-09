import { TabScreen } from "@/components/play/TabScreen";
import { loadCampaign } from "@/lib/campaign/load";

export const metadata = { title: "My Sollie" };

export default async function SolliePage() {
  return <TabScreen campaign={await loadCampaign()} tab="sollie" title="My Sollie" />;
}
