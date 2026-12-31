export type ParsedCount = { prefix: string; number: number; suffix: string };

/** Splits "750M+" into prefix, number and suffix. Null when there is no number. */
export function parseCount(value: string): ParsedCount | null {
  const m = /^([^\d]*?)(\d+(?:\.\d+)?)([\s\S]*)$/.exec(value);
  if (!m) return null;
  const [, prefix, digits, suffix] = m;
  // A word before the number (for example "Node 20") is not a count-up candidate.
  if (/[A-Za-z]/.test(prefix)) return null;
  return { prefix, number: Number(digits), suffix };
}

/**
 * True when a metric value counts up sensibly from 0: a plain number with an optional suffix.
 * A prefix ("<100ms") or a transition ("0 → 1", "Hours → minutes") would read wrong mid-count.
 */
export function countsUp(value: string): boolean {
  if (value.includes("→")) return false;
  const parsed = parseCount(value);
  return parsed !== null && parsed.prefix === "";
}
