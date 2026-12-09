import test from "node:test";
import assert from "node:assert/strict";
import {
  formatRelativeTime,
  isLikelyUrl,
  normalizePreviewUrl,
} from "./relativeTime";

test("formatRelativeTime returns compact relative units (now, 2m, 4h, 2d)", () => {
  const base = Date.parse("2026-12-08T16:00:00Z");
  assert.equal(formatRelativeTime("2026-12-08T15:59:45Z", base), "now");
  assert.equal(formatRelativeTime("2026-12-08T15:58:00Z", base), "2m");
  assert.equal(formatRelativeTime("2026-12-08T12:00:00Z", base), "4h");
  assert.equal(formatRelativeTime("2026-12-06T16:00:00Z", base), "2d");
  assert.equal(formatRelativeTime("invalid-date", base), "—");
});

test("isLikelyUrl and normalizePreviewUrl classify URLs vs search terms", () => {
  assert.equal(isLikelyUrl("https://ron-sho.tail99.ts.net/api"), true);
  assert.equal(isLikelyUrl("127.0.0.1:8791"), true);
  assert.equal(isLikelyUrl("localhost:3000/status"), true);
  assert.equal(isLikelyUrl("tailscale.com"), true);
  assert.equal(isLikelyUrl("find sse cancel bug"), false);
  assert.equal(isLikelyUrl("harness"), false);

  assert.equal(normalizePreviewUrl("127.0.0.1:8791"), "http://127.0.0.1:8791");
  assert.equal(normalizePreviewUrl("ron-sho.ts.net"), "https://ron-sho.ts.net");
});
