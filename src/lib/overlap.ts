/** A span of minutes from local midnight; `end > start`. */
export type Window = { start: number; end: number };

const DAY = 1440;
const mod = (m: number) => ((m % DAY) + DAY) % DAY;

/** "08:30" → 510. */
export function parseHHMM(s: string): number {
  const [h, m] = s.split(":").map(Number);
  return h * 60 + m;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

/** The zone's UTC offset in minutes at that instant (DST-aware). */
export function offsetMinutes(tz: string, at: Date): number {
  let f = formatters.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
    formatters.set(tz, f);
  }
  const p = Object.fromEntries(
    f.formatToParts(at).map((x) => [x.type, Number(x.value)]),
  );
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
  const minute = Math.floor(at.getTime() / 60_000) * 60_000;
  return Math.round((asUtc - minute) / 60_000);
}

/**
 * Where the owner's hours (in `homeTz`, wrapping midnight when `end <= start`) meet a working
 * day in `tz`, on `tz`'s calendar date at the instant `at`. `local` is in `tz` minutes, `home` the same windows in
 * `homeTz` minutes (a window crossing the owner's midnight keeps `end > 1440`).
 */
export function sharedWindows(o: {
  homeTz: string;
  hours: { start: string; end: string };
  workday: { start: string; end: string };
  tz: string;
  at: Date;
}): { local: Window[]; home: Window[]; minutes: number } {
  // Offsets at local noon of the visitor's date, so the switch day uses that day's offset.
  const utcMin = o.at.getUTCHours() * 60 + o.at.getUTCMinutes();
  const localMin = mod(utcMin + offsetMinutes(o.tz, o.at));
  const noon = new Date(o.at.getTime() + (720 - localMin) * 60_000);
  const shift = offsetMinutes(o.tz, noon) - offsetMinutes(o.homeTz, noon);
  const hs = parseHHMM(o.hours.start);
  let he = parseHHMM(o.hours.end);
  if (he <= hs) he += DAY;
  const ws = parseHHMM(o.workday.start);
  const we = parseHHMM(o.workday.end);
  const local: Window[] = [];
  for (const k of [-DAY, 0, DAY]) {
    const start = Math.max(ws, hs + shift + k);
    const end = Math.min(we, he + shift + k);
    if (end <= start) continue;
    const last = local.at(-1);
    if (last && start <= last.end) last.end = Math.max(last.end, end);
    else local.push({ start, end });
  }
  local.sort((a, b) => a.start - b.start);
  const home = local.map((w) => {
    const start = mod(w.start - shift);
    return { start, end: start + (w.end - w.start) };
  });
  const minutes = local.reduce((n, w) => n + w.end - w.start, 0);
  return { local, home, minutes };
}

/**
 * The key of the first region whose `match` list covers `tz`: entries ending in "/" are
 * prefixes, the rest exact zones. Unknown or unmatched zones give null.
 */
export function regionFor(
  tz: string,
  regions: readonly { key: string; match: readonly string[] }[],
): string | null {
  if (!tz) return null;
  for (const r of regions)
    if (r.match.some((m) => (m.endsWith("/") ? tz.startsWith(m) : tz === m)))
      return r.key;
  return null;
}
