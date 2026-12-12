import { notFound } from "next/navigation";
import { ProChartDemo } from "./Demo";

export const metadata = { title: "Pro chart (dev)" };

// Dev-only: the pro chart on a real CoinGecko question-sized set of candles. ?hidden=1 hides the name, ?coin=bitcoin.
export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return <ProChartDemo />;
}
