import type { Timezone } from "@/content/types";
import { offsetMinutes, regionFor } from "./overlap";
import { panelCopy } from "./timezone-copy";
import { nightPath } from "./world-map";

const pct = (m: number) => `${(m / 1440) * 100}%`;

function browserZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
  } catch {
    return "";
  }
}

function validZone(tz: string): boolean {
  if (!tz) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/**
 * Turns the server-rendered timezone tile into tabs: opens on the visitor's region (computed in
 * their own zone), recomputes every panel for now, places the "now" ticks and shades the night
 * side of the map. Recomputes when the page is shown again. Safe to run again on the same tile
 * (React re-runs it when a cached route is re-shown): a tab the visitor picked stays picked.
 * The cleanup removes listeners.
 */
export function enhanceTimezone(
  root: HTMLElement,
  t: Timezone,
  opts: { clock?: () => Date; visitorTz?: string } = {},
): () => void {
  const clock = opts.clock ?? (() => new Date());
  const visitorTz = opts.visitorTz ?? browserZone();
  const own = validZone(visitorTz) ? regionFor(visitorTz, t.regions) : null;
  const first = own ?? t.regions[0].key;

  const paint = (now: Date) => {
    for (const r of t.regions) {
      const panel = root.querySelector<HTMLElement>(
        `[data-tz-panel="${r.key}"]`,
      );
      if (!panel) continue;
      const isOwn = r.key === own;
      const tz = isOwn ? visitorTz : r.tz;
      const c = panelCopy({ region: r, tz, own: isOwn, at: now, t });
      const set = (sel: string, text: string) => {
        const el = panel.querySelector(sel);
        if (el) el.textContent = text;
      };
      set("[data-tz-when]", c.when);
      set("[data-tz-hours]", c.hours);
      set("[data-tz-mine]", c.mine);
      // Never remove React-owned nodes: hide the server segments, draw into the live layer.
      for (const s of panel.querySelectorAll<HTMLElement>(
        "[data-tz-seg-server]",
      ))
        s.hidden = true;
      const live = panel.querySelector<HTMLElement>("[data-tz-live]");
      if (live) {
        const spans = c.windows.map((w) => {
          const seg = document.createElement("span");
          seg.dataset.tzSeg = "";
          seg.className = "tz-seg";
          seg.style.left = pct(w.start);
          seg.style.width = pct(w.end - w.start);
          return seg;
        });
        const tick = document.createElement("span");
        tick.dataset.tzNow = "";
        tick.className = "tz-now";
        const utc = now.getUTCHours() * 60 + now.getUTCMinutes();
        tick.style.left = pct(
          (((utc + offsetMinutes(tz, now)) % 1440) + 1440) % 1440,
        );
        live.replaceChildren(...spans, tick);
      }
    }
    root.querySelector("[data-tz-night]")?.setAttribute("d", nightPath(now));
  };
  paint(clock());

  const tabs = [...root.querySelectorAll<HTMLButtonElement>("[data-tz-tab]")];
  const select = (key: string, focus = false) => {
    for (const tab of tabs) {
      const on = tab.dataset.tzTab === key;
      tab.setAttribute("aria-selected", String(on));
      tab.tabIndex = on ? 0 : -1;
      if (on && focus) tab.focus();
    }
    for (const p of root.querySelectorAll<HTMLElement>("[data-tz-panel]")) {
      p.toggleAttribute("data-tz-active", p.dataset.tzPanel === key);
      p.setAttribute("role", "tabpanel");
      p.setAttribute("aria-labelledby", `tz-tab-${p.dataset.tzPanel}`);
      p.tabIndex = 0;
    }
    for (const g of root.querySelectorAll("[data-tz-arc]"))
      g.parentElement?.toggleAttribute(
        "data-selected",
        g.getAttribute("data-tz-arc") === key,
      );
  };
  // The visitor's own choice, kept on the tile so a re-run does not undo it.
  const pick = (key: string, focus = false) => {
    root.dataset.tzPick = key;
    select(key, focus);
  };

  const ac = new AbortController();
  for (const tab of tabs) {
    tab.addEventListener("click", () => pick(tab.dataset.tzTab ?? first), {
      signal: ac.signal,
    });
    tab.addEventListener(
      "keydown",
      (e) => {
        const i = tabs.indexOf(tab);
        const to =
          e.key === "ArrowRight"
            ? (i + 1) % tabs.length
            : e.key === "ArrowLeft"
              ? (i - 1 + tabs.length) % tabs.length
              : e.key === "Home"
                ? 0
                : e.key === "End"
                  ? tabs.length - 1
                  : -1;
        if (to < 0) return;
        e.preventDefault();
        pick(tabs[to].dataset.tzTab ?? first, true);
      },
      { signal: ac.signal },
    );
  }
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.visibilityState === "visible") paint(clock());
    },
    { signal: ac.signal },
  );

  const kept = root.dataset.tzPick;
  select(kept && t.regions.some((r) => r.key === kept) ? kept : first);
  root.setAttribute("data-tz-ready", "");
  return () => {
    ac.abort();
    root.removeAttribute("data-tz-ready");
  };
}
