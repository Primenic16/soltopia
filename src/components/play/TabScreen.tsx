"use client";
// Simple tab screen with HUD + nav, used while a section is being built.
import type { ReactNode } from "react";
import type { CampaignIndex } from "@/lib/campaign/types";
import { Hud, PlayShell, type Tab } from "./PlayShell";

export function TabScreen({ campaign, tab, title, children }: { campaign: CampaignIndex; tab: Tab; title: string; children?: ReactNode }) {
  return (
    <PlayShell tone="twilight" tab={tab}>
      {(p) => (
        <>
          <Hud p={p} campaign={campaign} />
          <section className="territory">
            <h1 className="territory__title">{title}</h1>
            {children}
          </section>
        </>
      )}
    </PlayShell>
  );
}
