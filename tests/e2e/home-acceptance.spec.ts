import { expect, test } from "@playwright/test";
import {
  experience,
  home,
  process,
  profile,
  projects,
  services,
} from "../../src/content";

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("every section's facts are in the HTML", async ({ page }) => {
    await page.goto("/");
    const text = (await page.locator("body").textContent()) ?? "";
    for (const e of experience) expect(text).toContain(e.company);
    for (const s of services) expect(text).toContain(s.title);
    for (const slug of home.featured)
      expect(text).toContain(
        projects.find((p) => p.slug === slug)?.title ?? slug,
      );
    for (const step of process) expect(text).toContain(step.title);
    expect(text).toContain(home.closing.body);
  });

  test("the timezone tile lists every region's shared hours, US first", async ({
    page,
  }) => {
    await page.goto("/");
    const panels = page.locator("[data-tz-panel]");
    await expect(panels).toHaveCount(4);
    await expect(panels.first()).toHaveAttribute("data-tz-panel", "US");
    for (const p of await panels.all()) {
      await expect(p).toBeVisible();
      await expect(p.locator("[data-tz-when]")).toContainText(" – ");
    }
    await expect(page.locator("[data-tz-tabs]")).toBeHidden();
  });
});

for (const [width, height] of [
  [320, 640],
  [390, 844],
]) {
  test.describe(`phone ${width}px`, () => {
    test.use({ viewport: { width, height } });

    test("no horizontal scroll and the lite motion tier", async ({ page }) => {
      await page.goto("/");
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
      await expect(page.locator("html")).toHaveAttribute("data-motion", "lite");
    });

    test.describe("Honolulu visitor", () => {
      test.use({ timezoneId: "Pacific/Honolulu" });

      test("the timezone tile fits, two windows and all", async ({ page }) => {
        await page.clock.setFixedTime(new Date("2026-12-10T12:00:00Z"));
        await page.goto("/");
        const panel = page.locator('[data-tz-panel="US"]');
        await expect(panel.locator("[data-tz-when]")).toHaveText(
          "9am – 10:30am and 4:30pm – 6pm your time",
        );
        await expect(panel.locator("[data-tz-seg]")).toHaveCount(2);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);
        const spill = await page
          .locator("[data-tz]")
          .evaluate((el) => el.scrollWidth - el.clientWidth);
        expect(spill).toBeLessThanOrEqual(0);
      });
    });
  });
}

test.describe("desktop", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("the h1 accessible name is exactly the headline", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: profile.headline,
        exact: true,
      }),
    ).toHaveCount(1);
  });

  test("scrolling the whole page makes no failed requests", async ({
    page,
  }) => {
    const bad: string[] = [];
    page.on("response", (r) => {
      if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`);
    });
    page.on("console", (m) => {
      if (m.type() === "error") bad.push(m.text());
    });
    await page.goto("/");
    for (let y = 0; y < 12000; y += 600) {
      await page.mouse.wheel(0, 600);
      await page.waitForTimeout(80);
    }
    await page.waitForLoadState("networkidle");
    expect(bad).toEqual([]);
  });

  test("uses the rich motion tier", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-motion", "rich");
  });

  test("process steps are buttons that mark the current step", async ({
    page,
  }) => {
    await page.goto("/");
    const step = page.locator("#process").getByRole("button", { name: /04/ });
    await step.click();
    await expect(step).toHaveAttribute("aria-current", "step");
    await expect(page.locator("#process")).toContainText("Delivery");
  });

  test("flagship titles link to their pages", async ({ page }) => {
    await page.goto("/");
    for (const slug of home.featured) {
      expect(
        await page.locator(`a[href="/work/${slug}"]`).count(),
        slug,
      ).toBeGreaterThanOrEqual(1);
    }
  });
});

test.describe("reduced motion", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("no animation runs", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    const running = await page.evaluate(() => document.getAnimations().length);
    expect(running).toBe(0);
    await expect(page.locator("html")).toHaveAttribute("data-motion", "lite");
  });
});

const FIXED = new Date("2026-12-10T12:00:00Z");

test.describe("timezone tile", () => {
  for (const [tz, key, when, hours] of [
    ["Asia/Kolkata", "US", "9am – 3:30pm New York time", "6.5 hours"],
    ["Europe/London", "EU", "9am – 6pm your time", "9 hours"],
    ["America/Los_Angeles", "US", "9am – 12:30pm your time", "3.5 hours"],
    ["Australia/Adelaide", "AUS", "1pm – 6pm your time", "5 hours"],
    ["America/Toronto", "US", "9am – 3:30pm New York time", "6.5 hours"],
    ["Etc/UTC", "US", "9am – 3:30pm New York time", "6.5 hours"],
  ] as const) {
    test.describe(tz, () => {
      test.use({ timezoneId: tz });

      test(`opens on ${key}`, async ({ page }) => {
        await page.clock.setFixedTime(FIXED);
        await page.goto("/");
        await expect(page.locator("[data-tz][data-tz-ready]")).toHaveCount(1);
        await expect(page.locator(`[data-tz-tab="${key}"]`)).toHaveAttribute(
          "aria-selected",
          "true",
        );
        const panel = page.locator(`[data-tz-panel="${key}"]`);
        await expect(panel.locator("[data-tz-when]")).toHaveText(when);
        await expect(panel.locator("[data-tz-hours]")).toContainText(hours);
        await expect(page.locator("[data-tz-panel]:visible")).toHaveCount(1);
      });
    });
  }

  test("the tabs are laid out before the enhancer runs (no layout shift)", async ({
    page,
  }) => {
    await page.route(/\/_next\/static\/chunks\/.*\.js/, (r) => r.abort());
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-motion", /.+/);
    await expect(page.locator("[data-tz-tabs]")).toBeVisible();
    await expect(page.locator("[data-tz-panel]:visible")).toHaveCount(1);
  });

  test("the enhancer never removes server-rendered bar segments", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { tzRemoved: number };
      w.tzRemoved = 0;
      new MutationObserver((records) => {
        for (const r of records)
          for (const n of r.removedNodes)
            if (n instanceof Element && n.closest("[data-tz-bar]") === null)
              if (
                r.target instanceof Element &&
                r.target.closest("[data-tz-bar]")
              )
                w.tzRemoved++;
      }).observe(document, { childList: true, subtree: true });
    });
    await page.clock.setFixedTime(FIXED);
    await page.goto("/");
    await expect(page.locator("[data-tz][data-tz-ready]")).toHaveCount(1);
    expect(
      await page.evaluate(
        () => (window as unknown as { tzRemoved: number }).tzRemoved,
      ),
    ).toBe(0);
  });

  test("arrow keys move between tabs", async ({ page }) => {
    await page.clock.setFixedTime(FIXED);
    await page.goto("/");
    await expect(page.locator("[data-tz][data-tz-ready]")).toHaveCount(1);
    const selected = page.locator('[data-tz-tab][aria-selected="true"]');
    const first = (await selected.getAttribute("data-tz-tab")) ?? "";
    await selected.focus();
    await page.keyboard.press("ArrowRight");
    const next = page.locator('[data-tz-tab][aria-selected="true"]');
    await expect(next).not.toHaveAttribute("data-tz-tab", first);
    await expect(next).toBeFocused();
    const key = (await next.getAttribute("data-tz-tab")) ?? "";
    await expect(page.locator(`[data-tz-panel="${key}"]`)).toBeVisible();
    await expect(page.locator("[data-tz-panel]:visible")).toHaveCount(1);
  });
});

test("the timezone tablist is named and the map dots are sent once", async ({
  request,
}) => {
  const html = await (await request.get("/")).text();
  expect(html).toMatch(/role="tablist"[^>]*aria-label="[^"]+"/);
  const dots = html.match(/d="(M[\d.]+ [\d.]+h0){50}/g) ?? [];
  expect(dots).toHaveLength(1);
});

test.describe("bento layout", () => {
  const box = async (page: import("@playwright/test").Page, sel: string) => {
    const b = await page.locator(sel).first().boundingBox();
    if (!b) throw new Error(`no box for ${sel}`);
    return b;
  };

  test.describe("desktop", () => {
    test.use({ viewport: { width: 1280, height: 900 } });

    test("timezone has its own row, map beside the answer", async ({
      page,
    }) => {
      await page.goto("/");
      const drivers = await box(page, '[data-tile="daily-drivers"]');
      const howIWork = await box(page, '[data-tile="how-i-work"]');
      const tz = await box(page, '[data-tile="timezone"]');
      expect(tz.x).toBeCloseTo(howIWork.x, 0);
      expect(tz.x + tz.width).toBeCloseTo(drivers.x + drivers.width, 0);
      const map = await box(page, "[data-tz-map]");
      const tabs = await box(page, "[data-tz-tabs]");
      expect(map.x + map.width).toBeLessThan(tabs.x);
    });

    test("what I bring and certified share the row below, half each", async ({
      page,
    }) => {
      await page.goto("/");
      const tz = await box(page, '[data-tile="timezone"]');
      const wib = await box(page, '[data-tile="what-i-bring"]');
      const cert = await box(page, '[data-tile="certified"]');
      expect(wib.y).toBeGreaterThan(tz.y + tz.height);
      expect(cert.y).toBeCloseTo(wib.y, 0);
      expect(cert.width).toBeCloseTo(wib.width, 0);
    });
  });

  test.describe("tablet", () => {
    test.use({ viewport: { width: 800, height: 1000 } });

    test("how I work fills its row", async ({ page }) => {
      await page.goto("/");
      const howIWork = await box(page, '[data-tile="how-i-work"]');
      const drivers = await box(page, '[data-tile="daily-drivers"]');
      expect(howIWork.width).toBeCloseTo(drivers.width, 0);
    });
  });

  test.describe("phone", () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test("the map sits above the tabs", async ({ page }) => {
      await page.goto("/");
      const map = await box(page, "[data-tz-map]");
      const tabs = await box(page, "[data-tz-tabs]");
      expect(map.y + map.height).toBeLessThanOrEqual(tabs.y);
    });
  });
});
