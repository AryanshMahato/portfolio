import { expect, test } from "@playwright/test";
import { monogramSvg } from "../../src/lib/monogram";

test("home links an SVG icon and a 180px apple touch icon", async ({
  page,
  request,
}) => {
  await page.goto("/");
  const icon = await page
    .locator('link[rel="icon"][type="image/svg+xml"]')
    .getAttribute("href");
  expect(icon).toBeTruthy();
  const svg = await request.get(icon ?? "");
  expect(svg.headers()["content-type"]).toContain("image/svg+xml");
  expect(await svg.text()).toBe(monogramSvg());

  const apple = await page
    .locator('link[rel="apple-touch-icon"]')
    .getAttribute("href");
  expect(apple).toBeTruthy();
  const res = await request.get(apple ?? "");
  expect(res.headers()["content-type"]).toContain("image/png");
  const png = await res.body();
  expect(png.subarray(1, 4).toString()).toBe("PNG");
  expect(png.readUInt32BE(16)).toBe(180);
  expect(png.readUInt32BE(20)).toBe(180);

  await expect(page.locator('link[href*="favicon.ico"]')).toHaveCount(0);
});

// Browsers without SVG favicons (Safari before 26) and tools that want a raster icon.
test("home also links a 32px PNG icon", async ({ page, request }) => {
  await page.goto("/");
  const link = page.locator('link[rel="icon"][type="image/png"]');
  await expect(link).toHaveAttribute("sizes", "32x32");
  const res = await request.get((await link.getAttribute("href")) ?? "");
  expect(res.headers()["content-type"]).toContain("image/png");
  const png = await res.body();
  expect(png.readUInt32BE(16)).toBe(32);
  expect(png.readUInt32BE(20)).toBe(32);
});
