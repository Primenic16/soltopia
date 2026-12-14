import { notFound } from "next/navigation";
import { IntroPreview } from "./IntroPreview";

export const metadata = { title: "Story intro (dev)" };

// Dev-only: the opening pictures on their own, to review the text and the stand-in art without a new save.
export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return <IntroPreview />;
}
