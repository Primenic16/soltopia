"use client";
import { StoryIntro } from "@/components/play/StoryIntro";

export function IntroPreview() {
  return (
    <main className="onboard" style={{ maxWidth: 560, margin: "0 auto", padding: 16 }}>
      <StoryIntro onDone={() => window.location.reload()} />
    </main>
  );
}
