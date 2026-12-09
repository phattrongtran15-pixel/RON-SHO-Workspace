import test from "node:test";
import assert from "node:assert/strict";
import { MockHarnessClient } from "./mockHarnessClient";
import type { HarnessEvent } from "../contracts/harness";

test("MockHarnessClient bootstrap, session CRUD, filtering, and patch", async () => {
  const client = new MockHarnessClient({ handshakeDelayMs: 5, chunkDelayMs: 2 });
  const boot = await client.getBootstrap();
  assert.ok(boot.workspaces.length >= 3);
  assert.ok(boot.models.some((m) => m.model_id === "auto"));
  assert.equal(boot.quota_status.length, 4);

  const created = await client.createSession({
    title: "Verify Wave 1A",
    workspace_id: boot.workspaces[0].workspace_id,
    branch: boot.workspaces[0].default_branch,
    mode: "ask",
    model_id: "auto",
  });
  assert.equal(created.title, "Verify Wave 1A");
  assert.equal(created.saved, false);

  const patched = await client.patchSession(created.session_id, {
    title: "Renamed Session",
    saved: true,
  });
  assert.equal(patched.title, "Renamed Session");
  assert.equal(patched.saved, true);

  const savedOnly = await client.listSessions({ saved: true, q: "Renamed" });
  assert.equal(savedOnly.length, 1);
  assert.equal(savedOnly[0].session_id, created.session_id);
});

test("MockHarnessClient streams full SSE lifecycle and emits failover on Auto/failover prompt", async () => {
  const client = new MockHarnessClient({ handshakeDelayMs: 5, chunkDelayMs: 2 });
  const boot = await client.getBootstrap();
  const session = await client.createSession({
    workspace_id: boot.workspaces[0].workspace_id,
    branch: "wave-1a-mvp",
    mode: "plan",
    model_id: "auto",
  });

  const events: HarnessEvent[] = [];
  await client.startRun(
    session.session_id,
    {
      client_run_id: "cli-test-1",
      session_id: session.session_id,
      prompt: "Audit failover plan for @src/contracts/harness.ts",
      mode: "plan",
      model_id: "auto",
      thinking_budget: "medium",
      focus_mode: "hybrid",
      workspace_id: session.workspace_id,
      branch: session.branch,
    },
    (evt) => events.push(evt)
  );

  assert.ok(events.some((e) => e.type === "run_started"));
  assert.ok(events.some((e) => e.type === "reasoning_delta"));
  assert.ok(events.some((e) => e.type === "source_chips"));
  assert.ok(events.some((e) => e.type === "message_delta"));
  assert.ok(events.some((e) => e.type === "quota_update" && Boolean(e.failover_from)));
  const completed = events.find((e) => e.type === "run_completed");
  assert.ok(completed && completed.type === "run_completed" && completed.status === "DONE");
});

test("MockHarnessClient supports immediate cancel by client_run_id before run_started", async () => {
  const client = new MockHarnessClient({ handshakeDelayMs: 80, chunkDelayMs: 10 });
  const boot = await client.getBootstrap();
  const session = await client.createSession({
    workspace_id: boot.workspaces[0].workspace_id,
    branch: "wave-1a-mvp",
    mode: "ask",
    model_id: "gemini-2.5-pro-free",
  });

  const clientRunId = "cli-prestart-cancel";
  const controller = new AbortController();
  const events: HarnessEvent[] = [];

  const runPromise = client.startRun(
    session.session_id,
    {
      client_run_id: clientRunId,
      session_id: session.session_id,
      prompt: "Long running analysis",
      mode: "ask",
      model_id: "gemini-2.5-pro-free",
      thinking_budget: "high",
      workspace_id: session.workspace_id,
      branch: session.branch,
    },
    (evt) => events.push(evt),
    controller.signal
  );

  // Immediately cancel before run_started arrives
  const cancelRes = await client.cancelRun(clientRunId);
  controller.abort();
  await runPromise;

  assert.equal(cancelRes.status, "CANCELLED");
  assert.equal(events.some((e) => e.type === "run_started"), false);
  const completed = events.find((e) => e.type === "run_completed");
  assert.ok(completed && completed.type === "run_completed" && completed.status === "CANCELLED");
});
