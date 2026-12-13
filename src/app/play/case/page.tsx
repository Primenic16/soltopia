import { CaseNotebook } from "@/components/play/CaseNotebook";
import { loadCampaign } from "@/lib/campaign/load";

export const metadata = { title: "Case notebook" };

export default async function CasePage() {
  return <CaseNotebook campaign={await loadCampaign()} />;
}
