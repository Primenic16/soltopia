// Achievements. WORKING COPY: ChatGPT owns titles and descriptions; the
// project owner approves. Ids are stored in saves and on-chain memos, so keep
// ids stable. "onchain" ones can be recorded as a Solana devnet memo (no real money). First steps is
// recordable so a judge can earn an on-chain record in minutes (owner, 2026-12-12).
import type { AchievementDef } from "@/lib/achievements";

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: "first-mission", title: "First steps", description: "Clear your first mission.", art: "achv.first-mission", condition: { kind: "missions-cleared", count: 1 }, onchain: true },
  { id: "first-real-read", title: "Reads the real market", description: "Get every real-data question right in a mission.", art: "achv.first-real-read", condition: { kind: "missions-conquered", count: 1 } },
  {
    id: "market-fundamentals-master",
    title: "Market Fundamentals Master",
    description: "Clear the Market Fundamentals mastery challenge.",
    art: "achv.market-fundamentals-master",
    condition: { kind: "world-complete", world: "market-fundamentals" },
    onchain: true,
  },
  { id: "rival-first-win", title: "Rival beaten", description: "Beat the Daily Rival once.", art: "achv.rival-first-win", condition: { kind: "rival-wins", count: 1 } },
  { id: "rival-regular", title: "Daily regular", description: "Play the Daily Rival on 5 different days.", art: "achv.rival-regular", condition: { kind: "rival-played", count: 5 } },
];
