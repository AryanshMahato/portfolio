// Analytics events: names, the track call and small helpers. Safe for the browser: no content
// or server imports. Values are fixed keys only, never anything a visitor typed.
import type { ContactState } from "./contact-fields";

export const EVENT_NAMES = [
  "resume-download",
  "email-click",
  "email-copy",
  "contact-sent",
  "contact-failed",
  "cta-click",
  "social-click",
  "command-menu",
  "theme-toggle",
  "scroll-depth",
] as const;

export type EventName = (typeof EVENT_NAMES)[number];
export type EventProps = Record<string, string>;

declare global {
  interface Window {
    umami?: { track: (name: string, data?: EventProps) => unknown };
  }
}

const isEventName = (v: string | undefined): v is EventName =>
  (EVENT_NAMES as readonly string[]).includes(v ?? "");

/** Sends an event when the tracker is present; otherwise (blocked, preview, not loaded) nothing. */
export function track(name: EventName, props?: EventProps): void {
  if (typeof window === "undefined") return;
  try {
    if (props) window.umami?.track(name, props);
    else window.umami?.track(name);
  } catch {
    // Counting must never break the page.
  }
}

/** Attributes that make a link or button count when clicked (read by TrackClicks). */
export function trackAttrs(
  name: EventName,
  props: EventProps = {},
): Record<string, string> {
  const attrs: Record<string, string> = { "data-track": name };
  for (const [k, v] of Object.entries(props)) attrs[`data-track-${k}`] = v;
  return attrs;
}

/** The event an element's dataset describes (`data-track` plus `data-track-*`), if any. */
export function eventFromDataset(
  ds: Record<string, string | undefined>,
): { name: EventName; props?: EventProps } | null {
  const name = ds.track;
  if (!isEventName(name)) return null;
  const props: EventProps = {};
  for (const [k, v] of Object.entries(ds)) {
    const m = /^track([A-Z].*)$/.exec(k);
    if (m && v !== undefined)
      props[m[1].charAt(0).toLowerCase() + m[1].slice(1)] = v;
  }
  return Object.keys(props).length ? { name, props } : { name };
}

const NETWORKS: [RegExp, string][] = [
  [/(^|\.)linkedin\.com$/, "linkedin"],
  [/(^|\.)github\.com$/, "github"],
  [/(^|\.)credly\.com$/, "credly"],
  [/^blogs\.aryansh\.dev$/, "old-blog"],
];

/** A short network name for an outbound link. */
export function networkFor(url: string): string {
  const host = new URL(url).hostname;
  return NETWORKS.find(([re]) => re.test(host))?.[1] ?? host;
}

/** The event for a contact form result: the four choices when sent, the reason when it failed. */
export function contactEvent(
  state: ContactState,
  fd: FormData,
): { name: EventName; props: EventProps } | null {
  if (state.status === "sent") {
    const props: EventProps = {};
    for (const k of ["service", "stage", "timeline", "engagement"])
      props[k] = String(fd.get(k) ?? "");
    return { name: "contact-sent", props };
  }
  if (state.status === "limit" || state.status === "error")
    return { name: "contact-failed", props: { reason: state.status } };
  return null;
}

const DEPTHS = [50, 90];

/** Scroll depths (percent of the page) newly reached; scrollBottom is scrollY + viewport height. */
export function depthsReached(
  scrollBottom: number,
  total: number,
  fired: readonly number[],
): number[] {
  const pct = total > 0 ? (scrollBottom / total) * 100 : 100;
  return DEPTHS.filter((d) => pct >= d && !fired.includes(d));
}

/** `?notrack=1` switches counting off for this browser, `?notrack=0` back on. */
export function notrackAction(search: string): "disable" | "enable" | null {
  const v = new URLSearchParams(search).get("notrack");
  return v === "1" ? "disable" : v === "0" ? "enable" : null;
}
