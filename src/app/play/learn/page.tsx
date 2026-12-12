import { LearnScreen } from "@/components/play/LearnScreen";
import { loadCampaign } from "@/lib/campaign/load";
import { loadOutline } from "@/lib/campaign/outline";

export const metadata = { title: "What you'll learn" };

export default async function LearnPage() {
  const campaign = await loadCampaign();
  return <LearnScreen campaign={campaign} outline={await loadOutline(campaign)} />;
}
