import test from "node:test";
import assert from "node:assert/strict";
import {
  buildQrMatrix,
  filterSettingsNavItems,
  QR_SIZE,
} from "./qrMatrix";

test("buildQrMatrix produces deterministic 25x25 matrix with corner finder patterns", () => {
  const url = "https://ronsho-workstation.tail9a2f.ts.net";
  const m1 = buildQrMatrix(url);
  const m2 = buildQrMatrix(url);
  const m3 = buildQrMatrix("https://other-host.ts.net");

  assert.equal(m1.length, QR_SIZE);
  assert.equal(m1[0].length, QR_SIZE);
  assert.deepEqual(m1, m2);
  assert.notDeepEqual(m1, m3);

  // Verify top-left 7x7 finder corners and center dot
  assert.equal(m1[0][0], true);
  assert.equal(m1[0][6], true);
  assert.equal(m1[3][3], true);
  assert.equal(m1[1][1], false);
  // Separator ring outside finder is false
  assert.equal(m1[7][0], false);
});

test("filterSettingsNavItems matches label, group, and keywords case-insensitively", () => {
  const sample = [
    { id: "remote", group: "GENERAL", label: "Remote & Mobile", keywords: ["tailscale", "qr"] },
    { id: "local", group: "AI & HARNESS", label: "Local Model Server", keywords: ["ollama", "lm studio"] },
    { id: "memory", group: "AI & HARNESS", label: "Personal Memory", keywords: ["captain ron", "preferences"] },
  ];

  assert.equal(filterSettingsNavItems(sample, "").length, 3);
  assert.deepEqual(
    filterSettingsNavItems(sample, "tailscale").map((i) => i.id),
    ["remote"]
  );
  assert.deepEqual(
    filterSettingsNavItems(sample, "OLLAMA").map((i) => i.id),
    ["local"]
  );
  assert.deepEqual(
    filterSettingsNavItems(sample, "ai & harness").map((i) => i.id),
    ["local", "memory"]
  );
});
