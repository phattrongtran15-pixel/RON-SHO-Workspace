import test from "node:test";
import assert from "node:assert/strict";
import {
  estimateSessionTelemetry,
  filterChangedFiles,
  parseContextWindowTokens,
  parseUnifiedDiff,
  summarizeDiffTotals,
} from "./workspaceTelemetry";
import type { ModelDescriptor, WorkspaceMessage } from "../contracts/harness";

test("parseUnifiedDiff tracks old and new line numbers across hunks, deletions, and additions", () => {
  const rows = parseUnifiedDiff([
    "@@ -41,4 +41,6 @@ func Cancel() {",
    "   ctx := context.Background()",
    "-  run, ok := h.byServerID[id]",
    "+  run, ok := h.byServerID[id]",
    "+  if !ok { run, ok = h.byClientID[id] }",
    "   return run",
  ]);

  assert.equal(rows.length, 6);
  assert.equal(rows[0].type, "hunk");
  assert.equal(rows[1].oldLine, 41);
  assert.equal(rows[1].newLine, 41);
  assert.equal(rows[2].type, "del");
  assert.equal(rows[2].oldLine, 42);
  assert.equal(rows[2].newLine, null);
  assert.equal(rows[3].type, "add");
  assert.equal(rows[3].oldLine, null);
  assert.equal(rows[3].newLine, 42);
  assert.equal(rows[4].newLine, 43);
  assert.equal(rows[5].oldLine, 43);
  assert.equal(rows[5].newLine, 44);
});

test("summarizeDiffTotals aggregates file count, additions, and deletions", () => {
  const summary = summarizeDiffTotals([
    { additions: 37, deletions: 27 },
    { additions: 31, deletions: 24 },
    { additions: 37, deletions: 0 },
    { additions: 0, deletions: 37 },
  ]);

  assert.deepEqual(summary, {
    fileCount: 4,
    additions: 105,
    deletions: 88,
  });
});

test("filterChangedFiles filters paths case-insensitively", () => {
  const files = [
    { path: "src/contracts/harness.ts" },
    { path: "daemon/sse/stream_hub.go" },
  ];
  assert.equal(filterChangedFiles(files, "").length, 2);
  assert.equal(filterChangedFiles(files, "HARNESS").length, 1);
  assert.equal(filterChangedFiles(files, "stream_hub")[0].path, "daemon/sse/stream_hub.go");
});

test("parseContextWindowTokens and estimateSessionTelemetry calculate context ring percent and free-tier cost", () => {
  assert.equal(parseContextWindowTokens("128K"), 128_000);
  assert.equal(parseContextWindowTokens("1M"), 1_000_000);
  assert.equal(parseContextWindowTokens("64K"), 64_000);

  const model: ModelDescriptor = {
    model_id: "auto",
    label: "Auto (Quota Saver)",
    provider: "Auto",
    context_window: "128K",
    supports_thinking: true,
    is_auto: true,
  };

  const messages: WorkspaceMessage[] = [
    {
      message_id: "m1",
      session_id: "s1",
      role: "assistant",
      content: "Verified SSE keep-alive contract.",
      reasoning_trace: "Checked framing and cancel endpoints.",
      sources: [{ id: "src-1", title: "harness.ts", kind: "file" }],
      tokens_out: 850,
      status: "DONE",
      created_at_utc: "2026-12-08T17:00:00Z",
    },
  ];

  const telemetry = estimateSessionTelemetry(messages, model);
  assert.equal(telemetry.costDisplay, "$0.00");
  assert.equal(telemetry.contextLimit, 128_000);
  assert.ok(telemetry.estimatedTokens > 18_000);
  assert.ok(telemetry.contextPct >= 1 && telemetry.contextPct <= 100);
});
