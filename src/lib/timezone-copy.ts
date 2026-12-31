import type { Timezone } from "@/content/types";
import { parseHHMM, sharedWindows, type Window } from "./overlap";

const DAY = 1440;

/** Minutes from midnight as "9am", "3:30pm", "12am"; wraps past 24h. */
export function time12(min: number): string {
  const m = ((min % DAY) + DAY) % DAY;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  const hour = ((h + 11) % 12) + 1;
  return `${hour}${mm ? `:${String(mm).padStart(2, "0")}` : ""}${h < 12 ? "am" : "pm"}`;
}

const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"}`;

/** 390 → "6.5 hours", 540 → "9 hours", 60 → "1 hour", 405 → "6 hours 45 minutes". */
export function hoursLabel(minutes: number): string {
  if (minutes % 30 === 0) return plural(minutes / 60, "hour");
  const h = Math.floor(minutes / 60);
  const m = plural(minutes % 60, "minute");
  return h ? `${plural(h, "hour")} ${m}` : m;
}

export type PanelCopy = {
  when: string;
  hours: string;
  mine: string;
  /** Shared windows in the panel's zone, for the bar. */
  windows: Window[];
  /** The working day in the panel's zone, for the bar. */
  workday: Window;
};

/** The words and bar data for one region panel, computed for `tz` on the date of `at`. */
export function panelCopy(o: {
  region: Timezone["regions"][number];
  tz: string;
  own: boolean;
  at: Date;
  t: Timezone;
}): PanelCopy {
  const { t } = o;
  const shared = sharedWindows({
    homeTz: t.home.tz,
    hours: t.hours,
    workday: t.workday,
    tz: o.tz,
    at: o.at,
  });
  const workday = {
    start: parseHHMM(t.workday.start),
    end: parseHHMM(t.workday.end),
  };
  if (shared.minutes === 0)
    return { when: t.copy.none, hours: "", mine: "", windows: [], workday };
  const zone = o.own
    ? t.copy.yourTime
    : t.copy.cityTime.replace("{city}", o.region.city);
  const when = `${shared.local.map((w) => `${time12(w.start)} – ${time12(w.end)}`).join(" and ")} ${zone}`;
  const full = shared.minutes >= workday.end - workday.start;
  const hours = `${hoursLabel(shared.minutes)} ${t.copy.ofYourDay}${full ? ` ${t.copy.allOfIt}` : ""}`;
  const range = shared.home
    .map((w) => `${time12(w.start)}–${time12(w.end)}`)
    .join(" and ");
  const mine = t.copy.forMe
    .replace("{range}", range)
    .replace("{label}", t.home.label);
  return { when, hours, mine, windows: shared.local, workday };
}
