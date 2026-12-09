import test from "node:test";
import assert from "node:assert/strict";
import { createSseParser } from "./sseParser";
import { resolveHarnessBaseUrl, resolveHarnessMode } from "../contracts/harness";

test("resolveHarnessBaseUrl and resolveHarnessMode handle defaults and trailing slashes", () => {
  assert.equal(resolveHarnessBaseUrl(""), "/api/v1/workspace");
  assert.equal(resolveHarnessBaseUrl(undefined), "/api/v1/workspace");
  assert.equal(
    resolveHarnessBaseUrl("http://127.0.0.1:8791/"),
    "http://127.0.0.1:8791/api/v1/workspace"
  );
  assert.equal(
    resolveHarnessBaseUrl("https://ron-sho.tail99.ts.net"),
    "https://ron-sho.tail99.ts.net/api/v1/workspace"
  );
  assert.equal(resolveHarnessMode(undefined), "mock");
  assert.equal(resolveHarnessMode("mock"), "mock");
  assert.equal(resolveHarnessMode("LIVE"), "live");
});

test("SSE parser ignores : keep-alive comment lines and parses named and typed events", () => {
  const parser = createSseParser();
  const rawStream = [
    ": keep-alive",
    "",
    "event: run_started",
    'data: {"run_id":"run-1","client_run_id":"cli-1","work_id":"WRK-01","provider":"Gemini Free Pool","model_id":"gemini-2.5-pro-free"}',
    "",
    ": keep-alive",
    'data: {"type":"reasoning_delta","run_id":"run-1","delta":"Checking contracts..."}',
    "",
    'data: {"type":"message_delta","run_id":"run-1","delta":"Hello "}',
    "",
    ": heartbeat comment with extra text",
    'data: {"type":"run_completed","run_id":"run-1","status":"DONE","latency_ms":420,"tokens_out":12}',
    "",
    "",
  ].join("\n");

  const events = parser.push(rawStream);
  assert.equal(events.length, 4);
  assert.equal(events[0].type, "run_started");
  assert.equal(events[1].type, "reasoning_delta");
  assert.equal(events[2].type, "message_delta");
  assert.equal(events[3].type, "run_completed");
  if (events[3].type === "run_completed") {
    assert.equal(events[3].status, "DONE");
    assert.equal(events[3].tokens_out, 12);
  }

  // Unterminated final frame is emitted on flush()
  const trailing = parser.push('data: {"type":"message_delta","run_id":"run-1","delta":"tail"}');
  assert.equal(trailing.length, 0);
  const flushed = parser.flush();
  assert.equal(flushed.length, 1);
  assert.equal(flushed[0].type, "message_delta");
});

test("SSE parser handles arbitrary chunk splits and CRLF endings", () => {
  const parser = createSseParser();
  const part1 = ": keep-alive\r\n\r\nevent: quota_update\r\nda";
  const part2 = 'ta: {"provider":"OpenRouter Free","remaining_pct":58,"failover_from":"Gemini Free Pool"}\r\n\r\n';

  assert.deepEqual(parser.push(part1), []);
  const events = parser.push(part2);
  assert.equal(events.length, 1);
  assert.equal(events[0].type, "quota_update");
  if (events[0].type === "quota_update") {
    assert.equal(events[0].failover_from, "Gemini Free Pool");
    assert.equal(events[0].remaining_pct, 58);
  }
});
