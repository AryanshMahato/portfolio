import { expect, test } from "@playwright/test";
import { routes } from "./routes";

const viewports = [
  { name: "rich", width: 1440, height: 900 },
  { name: "lite", width: 390, height: 844 },
];

for (const vp of viewports)
  for (const route of routes)
    test(`${route} logs no console errors (${vp.name})`, async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      page.on("pageerror", (e) => errors.push(e.message));
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(route);
      await page.waitForLoadState("networkidle");
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(1000);
      expect(errors).toEqual([]);
    });
