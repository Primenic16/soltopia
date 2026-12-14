// The music (lib/music.ts): the learning and shop songs ship with its licence note, and every fight maps to a real song.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { FIGHT_TRACKS, SONG_FILE, SONGS } from "../src/lib/music.ts";
import { DUEL_TRACKS } from "../src/lib/duelMusic.ts";

test("the learning song is in public/, small enough for the web, and credited", () => {
  const file = `public${SONG_FILE}`;
  assert.ok(existsSync(file), file);
  assert.ok(statSync(file).size < 3_000_000, "re-encoded for the web");
  assert.match(readFileSync("public/audio/CREDITS.md", "utf8"), /StudioKolomna/);
});

test("every fight song exists", () => {
  const all = [...Object.values(FIGHT_TRACKS.mentor), ...Object.values(FIGHT_TRACKS.villain), FIGHT_TRACKS.islander, FIGHT_TRACKS.rival, FIGHT_TRACKS.pvp];
  for (const id of all) assert.ok(id in DUEL_TRACKS, id);
});

test("the shop song is in public/, small, credited, and loops inside the file", () => {
  const file = `public${SONGS.shop.file}`;
  assert.ok(existsSync(file), file);
  assert.ok(statSync(file).size < 3_000_000, "re-encoded for the web");
  assert.match(readFileSync("public/audio/CREDITS.md", "utf8"), /9JackJack8/);
  for (const s of Object.values(SONGS)) assert.ok(s.start >= 0 && s.start < s.end, s.file);
});
