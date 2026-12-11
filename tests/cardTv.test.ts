// A card's "tv": a real historical image with its credit and source page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseMission } from "../src/lib/campaign/validate.ts";

const mission = (tv: unknown) => ({
  id: "t-01", kind: "story", title: "T", goal: "G",
  steps: [
    { kind: "card", id: "c1", phase: "learn", title: "History", body: "Hi.", tv },
    { kind: "choice", id: "q1", phase: "practise", prompt: "P?", choices: [{ id: "a", label: "A" }, { id: "b", label: "B" }], answer: "a", explain: "E." },
  ],
});

test("tv: a credited local image parses", () => {
  const r = parseMission(mission({ src: "/history/ponzi.jpg", alt: "Charles Ponzi, 1920", credit: "Public domain, Wikimedia Commons", sourceUrl: "https://commons.wikimedia.org/wiki/File:Charles_Ponzi.jpg" }), "t.json", "w");
  assert.ok(r.ok, r.ok ? "" : r.errors.join("\n"));
});

test("tv: remote files, missing credit or a non-https source are rejected", () => {
  const good = { src: "/history/ponzi.jpg", alt: "A", credit: "C", sourceUrl: "https://commons.wikimedia.org/x" };
  for (const bad of [{ ...good, src: "https://example.com/x.jpg" }, { ...good, credit: "" }, { ...good, sourceUrl: "http://x.org/a" }, { ...good, src: "/history/../x.jpg" }]) {
    assert.equal(parseMission(mission(bad), "t.json", "w").ok, false);
  }
});
