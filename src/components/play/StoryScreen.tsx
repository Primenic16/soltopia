"use client";
// /play/story: the six story chapters inside the usual frame (StoryChapters).
import { PlayShell } from "./PlayShell";
import { StoryChapters } from "./StoryChapters";

export function StoryScreen() {
  return <PlayShell tone="twilight" tab="home">{() => <StoryChapters />}</PlayShell>;
}
