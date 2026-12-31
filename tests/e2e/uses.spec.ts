import { expect, test } from "@playwright/test";
import { uses, usesPage } from "../../src/content/uses";
import {
  USES_LOGO_NAMES,
  usesLogoFor,
  usesLogoId,
} from "../../src/icons/uses-logos";

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("/uses renders every category and item", async ({ page }) => {
    const res = await page.goto("/uses");
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveText(usesPage.title);
    for (const c of uses) {
      const section = page.locator(`section#${c.id}`);
      await expect(section.locator("h2")).toHaveText(c.title);
      const text = await section.innerText();
      for (const i of c.items)
        expect(text, `${c.id}: ${i.name}`).toContain(i.name);
    }
  });
});

test("item links open the official site in a new tab", async ({ page }) => {
  await page.goto("/uses");
  for (const c of uses)
    for (const i of c.items) {
      if (!i.url) continue;
      const a = page.locator(`section#${c.id} a[href="${i.url}"]`);
      await expect(a, i.name).toHaveCount(1);
      await expect(a).toHaveAttribute("target", "_blank");
      await expect(a).toHaveAttribute("rel", "noreferrer");
      await expect(a).toContainText(i.name);
    }
  const custom = page.locator("#ai li", { hasText: "Custom skills" });
  await expect(custom.locator("a")).toHaveCount(0);
  expect(await custom.evaluate((e) => getComputedStyle(e).cursor)).not.toBe(
    "pointer",
  );
});

test("the home tile's /uses#ai link lands on the AI section", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.locator('a[href="/uses#ai"]').first().click();
  await expect(page).toHaveURL(/\/uses#ai$/);
  const heading = page.locator("#ai h2");
  await expect
    .poll(async () => (await heading.boundingBox())?.y ?? -1)
    .toBeGreaterThanOrEqual(64);
  const box = await heading.boundingBox();
  expect(box && box.y + box.height).toBeLessThanOrEqual(900);
});

test("a direct load of /uses#ai shows the AI section", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/uses#ai");
  const heading = page.locator("#ai h2");
  // The browser scrolls smoothly; wait for it to settle with the heading below the nav.
  await expect
    .poll(async () => {
      const b = await heading.boundingBox();
      return !!b && b.y >= 64 && b.y + b.height <= 900;
    })
    .toBe(true);
});

test("tool grids keep list semantics", async ({ request }) => {
  const html = await (await request.get("/uses")).text();
  expect(html.match(/<ul[^>]*role="list"/g) ?? []).toHaveLength(uses.length);
});

test("no horizontal scroll at 390", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/uses");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test("name and note stay separate words for text readers", async ({
  request,
}) => {
  const html = await (await request.get("/uses")).text();
  const text = html.replace(/<[^>]+>/g, "");
  expect(text).toContain("Neovim Vim-fork");
  expect(text).toContain("usability Primary editor");
  expect(text).not.toContain("NeovimVim");
});

test.describe("without JavaScript (descriptions)", () => {
  test.use({ javaScriptEnabled: false });
  test("every row shows its description", async ({ page }) => {
    await page.goto("/uses");
    let checked = 0;
    for (const c of uses)
      for (const i of c.items) {
        if (!i.description) continue;
        checked++;
        const row = page
          .locator(`section#${c.id} li`)
          .filter({ has: page.getByText(i.name, { exact: true }) });
        await expect(row, i.name).toContainText(i.description);
      }
    expect(checked).toBe(40);
  });
});

test.describe("without JavaScript (logos)", () => {
  test.use({ javaScriptEnabled: false });
  test("every row shows a logo or a monogram", async ({ page }) => {
    await page.goto("/uses");
    let checked = 0;
    for (const c of uses)
      for (const i of c.items) {
        checked++;
        const row = page
          .locator(`section#${c.id} li`)
          .filter({ has: page.getByText(i.name, { exact: true }) });
        const logo = row.locator('svg use[href^="/uses-logos.svg#"]');
        const mono = row.locator("[data-mono]");
        if (usesLogoFor(i.name)) {
          await expect(logo, i.name).toHaveCount(1);
          await expect(logo).toHaveAttribute(
            "href",
            `/uses-logos.svg#${usesLogoId(i.name)}`,
          );
          await expect(mono, i.name).toHaveCount(0);
        } else {
          await expect(mono, i.name).toHaveAttribute("data-mono", i.mono ?? "");
          await expect(mono).toHaveText("");
          await expect(logo, i.name).toHaveCount(0);
        }
      }
    expect(checked).toBe(42);
  });
});

test("the uses sprite serves every symbol", async ({ request }) => {
  const res = await request.get("/uses-logos.svg");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("image/svg+xml");
  const body = await res.text();
  for (const n of USES_LOGO_NAMES)
    expect(body, n).toContain(`id="${usesLogoId(n)}"`);
});

test("hovered logos stay visible against the panel (dark)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/uses");
  for (const name of ["Bun", "Plane", "GitHub", "Cursor"]) {
    const row = page
      .locator("li a")
      .filter({ has: page.getByText(name, { exact: true }) });
    await row.hover();
    // Let the 0.15s colour transition finish before measuring.
    await page.waitForTimeout(300);
    const ratio = await row.evaluate((a) => {
      const lum = (c: string) => {
        const [r, g, b] = (c.match(/[\d.]+/g) ?? []).slice(0, 3).map((v) => {
          const s = Number(v) / 255;
          return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const fg = getComputedStyle(a.querySelector("svg.logo") as Element).color;
      const bg = getComputedStyle(a).backgroundColor;
      const [hi, lo] = [lum(fg), lum(bg)].sort((x, y) => y - x);
      return (hi + 0.05) / (lo + 0.05);
    });
    expect(ratio, name).toBeGreaterThanOrEqual(3);
  }
});
