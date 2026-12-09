// Campaign structure: worlds → story missions → one mastery challenge per world.
// Sizes are data, not code: a world holds as many missions as its world.json lists.
import type { MissionKind } from "../lesson/types.ts";

export type WorldStatus = "live" | "planned";

/** What the map and world screens need about a mission (no lesson content). */
export type MissionSummary = {
  id: string;
  world: string;
  kind: MissionKind;
  /** 1-based position in its world (mastery comes after the last story mission). */
  num: number;
  title: string;
  goal: string;
  questions: number;
  live: number;
};

export type WorldSummary = {
  id: string;
  /** 1-based position in the campaign. */
  num: number;
  status: WorldStatus;
  title: string;
  blurb: string;
  art: { diorama?: string; fragment?: string };
  missions: MissionSummary[];
  mastery: MissionSummary | null;
};

export type CampaignIndex = {
  title: string;
  worlds: WorldSummary[];
};

/** content/campaign/campaign.json */
export type CampaignFile = { version: 1; title: string; worlds: string[] };

/** content/campaign/worlds/<id>/world.json */
export type WorldFile = {
  id: string;
  status: WorldStatus;
  title: string;
  blurb: string;
  art?: { diorama?: string; fragment?: string };
  missions: string[];
  mastery: string | null;
};
