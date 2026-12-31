// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from "vitest";
import { home } from "@/content";
import { enhanceTimezone } from "./timezone-enhance";

const t = home.timezone;

/** The parts of the server-rendered tile the enhancer reads and writes. */
function tile(): HTMLElement {
  const root = document.createElement("div");
  root.dataset.tz = "";
  const svg = `<svg><path data-tz-night d=""></path>${t.regions.map((r) => `<g><path data-tz-arc="${r.key}"></path></g>`).join("")}</svg>`;
  const tabs = `<div role="tablist" data-tz-tabs>${t.regions.map((r) => `<button type="button" role="tab" data-tz-tab="${r.key}" id="tz-tab-${r.key}">${r.key}</button>`).join("")}</div>`;
  const panels = t.regions
    .map(
      (r) =>
        `<section data-tz-panel="${r.key}"><p data-tz-when></p><p data-tz-hours></p><div data-tz-bar><span data-tz-live></span></div><p data-tz-mine></p></section>`,
    )
    .join("");
  root.innerHTML = svg + tabs + panels;
  document.body.append(root);
  return root;
}

const selected = (root: HTMLElement) =>
  root
    .querySelector('[data-tz-tab][aria-selected="true"]')
    ?.getAttribute("data-tz-tab");
const tickLeft = (root: HTMLElement, key: string) =>
  root.querySelector<HTMLElement>(`[data-tz-panel="${key}"] [data-tz-now]`)
    ?.style.left;

afterEach(() => {
  document.body.innerHTML = "";
});

describe("enhanceTimezone", () => {
  it("makes every tabpanel focusable", () => {
    const root = tile();
    enhanceTimezone(root, t, { visitorTz: "Asia/Kolkata" });
    for (const p of root.querySelectorAll("[data-tz-panel]"))
      expect(p.getAttribute("tabindex")).toBe("0");
  });

  it("keeps the visitor's pick when it runs again on the same tile", () => {
    const root = tile();
    const stop = enhanceTimezone(root, t, { visitorTz: "America/New_York" });
    expect(selected(root)).toBe("US");
    root.querySelector<HTMLButtonElement>('[data-tz-tab="JP"]')?.click();
    expect(selected(root)).toBe("JP");
    stop();
    enhanceTimezone(root, t, { visitorTz: "America/New_York" });
    expect(selected(root)).toBe("JP");
  });

  it("recomputes when the page becomes visible again", () => {
    const root = tile();
    let now = new Date("2026-12-10T06:00:00Z");
    const stop = enhanceTimezone(root, t, {
      visitorTz: "Europe/Berlin",
      clock: () => now,
    });
    const before = tickLeft(root, "EU");
    now = new Date("2026-12-10T18:00:00Z");
    document.dispatchEvent(new Event("visibilitychange"));
    expect(tickLeft(root, "EU")).not.toBe(before);
    stop();
    const after = tickLeft(root, "EU");
    now = new Date("2026-12-10T22:00:00Z");
    document.dispatchEvent(new Event("visibilitychange"));
    expect(tickLeft(root, "EU")).toBe(after);
  });
});
