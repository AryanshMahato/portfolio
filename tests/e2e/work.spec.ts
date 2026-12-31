import { expect, test } from "@playwright/test";
import { home, projects } from "../../src/content";
import { formatPeriod } from "../../src/lib/period";
import { flagships } from "../../src/lib/projects";

test.use({ javaScriptEnabled: false });

test("/work lists every project without JavaScript", async ({ page }) => {
  const res = await page.goto("/work");
  expect(res?.status()).toBe(200);
  await expect(page.locator("h1")).toHaveCount(1);
  for (const p of projects) {
    await expect(
      page.getByText(p.title, { exact: true }).first(),
    ).toBeVisible();
  }
  for (const p of projects) {
    const links = page.locator(`a[href="/work/${p.slug}"]`);
    if (home.featured.includes(p.slug)) {
      expect(await links.count()).toBeGreaterThanOrEqual(1);
    } else {
      await expect(links).toHaveCount(0);
    }
  }
});

test("/work flagship cards show their period and two metrics", async ({
  page,
}) => {
  await page.goto("/work");
  await expect(page.locator("main h2")).toHaveCount(2);
  for (const p of flagships()) {
    const cs = p.caseStudy;
    if (!cs) throw new Error("flagship without caseStudy");
    const card = page.locator("article").filter({
      has: page.locator(`h3 a[href="/work/${p.slug}"]`),
    });
    await expect(card).toHaveCount(1);
    const text = (await card.innerText()).replace(/\s+/g, " ");
    expect(text).toContain(formatPeriod(cs.period));
    for (const m of cs.metrics.slice(0, 2)) {
      expect(text).toContain(m.value);
      expect(text).toContain(m.label);
    }
  }
});

test("/work has no horizontal scroll at 390px", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/work");
  const w = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(w).toBeLessThanOrEqual(390);
});
