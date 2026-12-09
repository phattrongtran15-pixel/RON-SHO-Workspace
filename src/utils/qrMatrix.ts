/**
 * Generates a crisp, deterministic 25x25 QR-style matrix (Version 2 layout)
 * with genuine 7x7 finder patterns, quiet separators, timing patterns,
 * 5x5 alignment square, and deterministic hash-seeded payload modules for any URL.
 */
export const QR_SIZE = 25;

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function drawFinder(grid: boolean[][], reserved: boolean[][], top: number, left: number) {
  for (let r = -1; r <= 7; r += 1) {
    for (let c = -1; c <= 7; c += 1) {
      const rr = top + r;
      const cc = left + c;
      if (rr < 0 || rr >= QR_SIZE || cc < 0 || cc >= QR_SIZE) continue;
      reserved[rr][cc] = true;
      const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
      const onBorder = r === 0 || r === 6 || c === 0 || c === 6;
      const inCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
      grid[rr][cc] = inOuter && (onBorder || inCenter);
    }
  }
}

function drawAlignment(grid: boolean[][], reserved: boolean[][], centerR: number, centerC: number) {
  for (let r = -2; r <= 2; r += 1) {
    for (let c = -2; c <= 2; c += 1) {
      const rr = centerR + r;
      const cc = centerC + c;
      reserved[rr][cc] = true;
      const onEdge = Math.abs(r) === 2 || Math.abs(c) === 2;
      const isCenter = r === 0 && c === 0;
      grid[rr][cc] = onEdge || isCenter;
    }
  }
}

export function buildQrMatrix(payload: string): boolean[][] {
  const grid: boolean[][] = Array.from({ length: QR_SIZE }, () =>
    Array.from({ length: QR_SIZE }, () => false)
  );
  const reserved: boolean[][] = Array.from({ length: QR_SIZE }, () =>
    Array.from({ length: QR_SIZE }, () => false)
  );

  // 3 Corner Finder Patterns
  drawFinder(grid, reserved, 0, 0);
  drawFinder(grid, reserved, 0, QR_SIZE - 7);
  drawFinder(grid, reserved, QR_SIZE - 7, 0);

  // Version 2 Alignment Pattern at (18, 18)
  drawAlignment(grid, reserved, 18, 18);

  // Timing Patterns
  for (let i = 8; i < QR_SIZE - 8; i += 1) {
    reserved[6][i] = true;
    reserved[i][6] = true;
    grid[6][i] = i % 2 === 0;
    grid[i][6] = i % 2 === 0;
  }

  // Deterministic PRNG seeded from payload string
  let state = hashString(payload || "https://ron-sho.ts.net");
  const nextBit = (): boolean => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return ((state >>> 0) & 1) === 1;
  };

  for (let r = 0; r < QR_SIZE; r += 1) {
    for (let c = 0; c < QR_SIZE; c += 1) {
      if (!reserved[r][c]) {
        grid[r][c] = nextBit();
      }
    }
  }

  return grid;
}

export interface SettingsNavSearchItem {
  id: string;
  group: string;
  label: string;
  keywords: string[];
}

export function filterSettingsNavItems<T extends SettingsNavSearchItem>(
  items: T[],
  query: string
): T[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return items;
  return items.filter((item) => {
    const haystack = [item.label, item.group, ...item.keywords]
      .join(" ")
      .toLowerCase();
    return haystack.includes(normalized);
  });
}
