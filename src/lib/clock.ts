const formatters = new Map<string, Intl.DateTimeFormat>();

/** 24-hour HH:MM in an IANA time zone (DST-aware, never a fixed offset). */
export function formatClock(date: Date, tz: string): string {
  let f = formatters.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-GB", {
      timeZone: tz,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    formatters.set(tz, f);
  }
  return f.format(date);
}

/** Milliseconds until the next whole minute, so a clock ticks when its minute changes. */
export function msToNextMinute(now: Date): number {
  return 60_000 - (now.getTime() % 60_000);
}
