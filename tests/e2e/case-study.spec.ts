import { expect, test } from "@playwright/test";
import { formatPeriod } from "../../src/lib/period";
import { flagships, nextFlagship } from "../../src/lib/projects";
import { diagramFacts } from "./diagram-source";

const list = flagships();

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  for (const p of list) {
    test(`/work/${p.slug} renders every fact`, async ({ page }) => {
      const cs = p.caseStudy;
      if (!cs) throw new Error("flagship without caseStudy");
      const res = await page.goto(`/work/${p.slug}`);
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator("h1")).toHaveText(p.title);
      const text = (await page.locator("main").innerText()).replace(
        /\s+/g,
        " ",
      );
      const norm = (s: string) => s.replace(/\s+/g, " ");
      expect(text).toContain(formatPeriod(cs.period));
      expect(text).toContain(norm(cs.role));
      if (cs.teamSize) expect(text).toContain(norm(cs.teamSize));
      for (const m of cs.metrics) {
        expect(text).toContain(norm(m.value));
        expect(text).toContain(norm(m.label));
      }
      expect(text).toContain(norm(cs.problem));
      for (const m of cs.myPart) expect(text).toContain(norm(m));
      for (const h of cs.hardParts) {
        expect(text).toContain(norm(h.title));
        expect(text).toContain(norm(h.detail));
      }
      if (cs.learnings) expect(text).toContain(norm(cs.learnings));
      for (const n of diagramFacts(p.slug).nodes)
        if (n.hover) expect(text).toContain(norm(n.hover));
      for (const o of cs.outcome) expect(text).toContain(norm(o));
      const next = nextFlagship(p.slug);
      await expect(
        page.locator(`a[href="/work/${next?.slug}"]`).last(),
      ).toBeVisible();
    });
  }

  test("card slugs and unknown slugs return 404", async ({ request }) => {
    for (const slug of ["arc-by-sourcefuse", "no-such-project"]) {
      const res = await request.get(`/work/${slug}`);
      expect(res.status()).toBe(404);
      const html = await res.text();
      expect(html).toContain("could not be found");
      expect(html).toContain("<nav");
    }
  });
});

for (const p of list) {
  for (const width of [360, 768, 1024, 1280, 1440]) {
    test(`/work/${p.slug} at ${width}px: no horizontal scroll, labels at least 11px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/work/${p.slug}`);
      const w = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(w).toBeLessThanOrEqual(width);
      const svgs = page
        .locator("main figure[data-diagram] svg.dg-svg")
        .locator("visible=true");
      await expect(svgs).toHaveCount(1);
      // Rendered label size = layout font size scaled by rendered width / viewBox width.
      const px = await svgs.first().evaluate((el) => {
        const svg = el as SVGSVGElement;
        return (
          (svg.getBoundingClientRect().width / svg.viewBox.baseVal.width) *
          Number(svg.dataset.dgMinFont)
        );
      });
      expect(px).toBeGreaterThanOrEqual(11);
    });
  }

  for (const [name, width, height] of [
    ["1440", 1440, 900],
    ["390", 390, 844],
  ] as const) {
    test(`screenshot ${p.slug} at ${name}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto(`/work/${p.slug}`);
      await page.waitForLoadState("networkidle");
      for (let y = 0; y < 9000; y += 500) {
        await page.mouse.wheel(0, 500);
        await page.waitForTimeout(40);
      }
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(300);
      await page.screenshot({
        path: `test-results/diagrams/${p.slug}-${name}.png`,
        fullPage: true,
      });
      await page
        .locator("main figure[data-diagram] svg.dg-svg")
        .locator("visible=true")
        .first()
        .screenshot({
          path: `test-results/diagrams/${p.slug}-${name}-diagram.png`,
        });
    });
  }
}

test("clicking the first flagship on the home page opens its case study", async ({
  page,
}) => {
  const first = list[0];
  await page.goto("/");
  await page
    .locator(`a[href="/work/${first.slug}"]`)
    .filter({ hasText: first.title })
    .first()
    .click();
  await page.waitForURL(`**/work/${first.slug}`);
  await expect(page.locator("h1:visible")).toHaveText(first.title);
});
