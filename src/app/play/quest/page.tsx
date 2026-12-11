import { QuestScreen } from "@/components/play/QuestScreen";
import { loadCampaign } from "@/lib/campaign/load";

export const metadata = { title: "Daily Quest" };

export default async function QuestPage() {
  return <QuestScreen campaign={await loadCampaign()} />;
}
