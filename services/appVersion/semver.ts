type Parsed = { core: number[]; pre: string[] };

// "1.2.3", "v1.2", "1.2.3-beta.1", "1.2.3+build.7" (build metadata is ignored, as semver says).
const PATTERN = /^v?(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/;

export function parseVersion(v: unknown): Parsed | null {
  if (typeof v !== 'string') return null;
  const m = PATTERN.exec(v.trim());
  if (!m) return null;
  return { core: [m[1], m[2], m[3]].map((n) => Number(n ?? 0)), pre: m[4] ? m[4].split('.') : [] };
}

const isNum = (s: string) => /^\d+$/.test(s);

function comparePre(a: string[], b: string[]): number {
  // A release ranks above any pre-release of the same version
  if (!a.length || !b.length) return a.length ? -1 : b.length ? 1 : 0;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i] === undefined) return -1;
    if (b[i] === undefined) return 1;
    if (a[i] === b[i]) continue;
    if (isNum(a[i]) && isNum(b[i])) return Number(a[i]) < Number(b[i]) ? -1 : 1;
    if (isNum(a[i]) !== isNum(b[i])) return isNum(a[i]) ? -1 : 1;
    return a[i] < b[i] ? -1 : 1;
  }
  return 0;
}

/** -1, 0 or 1 as `a` is below, equal to or above `b`; null when either is not a version. */
export function compareVersions(a: unknown, b: unknown): -1 | 0 | 1 | null {
  const pa = parseVersion(a);
  const pb = parseVersion(b);
  if (!pa || !pb) return null;
  for (let i = 0; i < 3; i++) if (pa.core[i] !== pb.core[i]) return pa.core[i] < pb.core[i] ? -1 : 1;
  return comparePre(pa.pre, pb.pre) as -1 | 0 | 1;
}

/** True only when both are versions and `a` is below `b`. */
export const isBelow = (a: unknown, b: unknown) => compareVersions(a, b) === -1;
