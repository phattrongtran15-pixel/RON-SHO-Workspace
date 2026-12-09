import test from "node:test";
import assert from "node:assert/strict";
import {
  buildCommandPaletteItems,
  buildRankedSources,
  computeSimpleLineDiff,
  INITIAL_ISSUES,
  INITIAL_SPACES,
  matchBotMentions,
  searchCommandPalette,
} from "./workspaceShellData";
import { INITIAL_RECIPES } from "../components/CockpitViews";

test("matchBotMentions returns matching multi-AI council bots for @ mentions", () => {
  assert.equal(matchBotMentions("hello world").length, 0);
  assert.equal(matchBotMentions("Ask @").length, 4);
  const arch = matchBotMentions("Please verify @arch");
  assert.equal(arch.length, 1);
  assert.equal(arch[0].handle, "@architect");
});

test("computeSimpleLineDiff classifies unchanged, deleted, and added artifact lines", () => {
  const diff = computeSimpleLineDiff("line A\nline B", "line A\nline C");
  assert.ok(diff.some((d) => d.kind === "del" && d.text === "line B"));
  assert.ok(diff.some((d) => d.kind === "add" && d.text === "line C"));
  assert.ok(diff.some((d) => d.kind === "same" && d.text === "line A"));
});

test("buildRankedSources separates Internal and Web citations with sequential ranks", () => {
  const ranked = buildRankedSources([
    { id: "c1", title: "custom.ts", kind: "file", path: "src/custom.ts" },
    { id: "c2", title: "RFC 8895", kind: "web", url: "https://example.com/rfc" },
  ]);
  assert.equal(ranked[0].rank, 1);
  assert.equal(ranked[0].origin, "Internal");
  assert.equal(ranked[1].rank, 2);
  assert.equal(ranked[1].origin, "Web");
  assert.ok(ranked.some((r) => r.origin === "Internal"));
  assert.ok(ranked.some((r) => r.origin === "Web"));
});

test("searchCommandPalette searches across Sessions, Issues, Spaces, Recipes, and Settings", () => {
  const items = buildCommandPaletteItems({
    sessions: [
      {
        session_id: "s1",
        work_id: "WRK-2026-0418",
        title: "SSE Keep-Alive Contract",
        workspace_id: "ws-ronsho-aios",
        branch: "wave-1a-mvp",
        mode: "plan",
        model_id: "auto",
        saved: true,
        status: "DONE",
        created_at_utc: "2026-12-08T10:00:00Z",
        updated_at_utc: "2026-12-08T10:00:00Z",
      },
    ],
    issues: INITIAL_ISSUES,
    spaces: INITIAL_SPACES,
    recipes: INITIAL_RECIPES,
  });

  assert.ok(searchCommandPalette(items, "RON-104").some((i) => i.category === "Issues"));
  assert.ok(searchCommandPalette(items, "Tailscale QR").some((i) => i.category === "Settings"));
  assert.ok(searchCommandPalette(items, "Watchdog").some((i) => i.category === "Recipes"));
  assert.ok(searchCommandPalette(items, "Quota Mesh").some((i) => i.category === "Spaces"));
});
