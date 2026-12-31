import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { flagships } from "../../src/lib/projects";
import { diagramFacts } from "./diagram-source";

const list = flagships();
// Go E-commerce has the narrowest wide layout, so its steps sit beside it at 1560.
const BESIDE = "go-ecommerce-platform";

const visibleSvg = (page: Page) =>
  page
    .locator("main figure[data-diagram] svg.dg-svg")
    .locator("visible=true")
    .first();

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  for (const p of list)
    test(`/work/${p.slug} has both diagram layouts and every note and step`, async ({
      page,
    }) => {
      await page.goto(`/work/${p.slug}`);
      const fig = page.locator(`figure[data-diagram="${p.slug}"]`);
      await expect(fig.locator("svg.dg-wide")).toHaveCount(1);
      await expect(fig.locator("svg.dg-phone")).toHaveCount(1);
      const text = (await page.locator("main").innerText()).replace(
        /\s+/g,
        " ",
      );
      const facts = diagramFacts(p.slug);
      for (const n of facts.nodes) if (n.hover) expect(text).toContain(n.hover);
      for (const s of facts.steps) expect(text).toContain(s.title);
    });
});

// At 1280 the steps sit below the diagram, so scrolling never lights one.
test("at rest nothing is dimmed", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`/work/${BESIDE}`);
  await visibleSvg(page).scrollIntoViewIfNeeded();
  await page.mouse.move(2, 2);
  await expect(page.locator(".dg-dim")).toHaveCount(0);
});

test("hovering a node shows its note and lights only its own edges", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`/work/${BESIDE}`);
  const svg = visibleSvg(page);
  await svg.scrollIntoViewIfNeeded();
  const node = svg.locator('.dg-node[data-node="checkout"]');
  await node.hover();
  const note = page.locator(`figure[data-diagram="${BESIDE}"] .dg-note`);
  await expect(note).toBeVisible();
  await expect(note).toContainText("Order placement and order states");
  const lit = await svg
    .locator(".dg-edge.is-on")
    .evaluateAll((els) =>
      els.map((e) => [e.getAttribute("data-from"), e.getAttribute("data-to")]),
    );
  expect(lit.length).toBeGreaterThan(0);
  for (const [from, to] of lit) expect([from, to]).toContain("checkout");
  await page.mouse.move(2, 2);
  await expect(page.locator(".dg-dim")).toHaveCount(0);
});

test("keyboard focus shows the note", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`/work/${BESIDE}`);
  const node = visibleSvg(page).locator(".dg-node[tabindex]").first();
  await node.focus();
  await expect(
    page.locator(`figure[data-diagram="${BESIDE}"] .dg-note`),
  ).toBeVisible();
});

test.describe("touch phone", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });
  test("tap shows the note and a tap elsewhere hides it", async ({ page }) => {
    await page.goto(`/work/${BESIDE}`);
    const svg = visibleSvg(page);
    await expect(svg).toHaveAttribute("data-dg-variant", "phone");
    await svg.locator(".dg-node[tabindex]").first().tap();
    const note = page.locator(`figure[data-diagram="${BESIDE}"] .dg-note`);
    await expect(note).toBeVisible();
    await page.locator("h1").tap();
    await expect(note).toBeHidden();
  });
});

test("scroll steps light in the middle of the screen and rest before the first", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1560, height: 1000 });
  await page.goto(`/work/${BESIDE}`);
  const fig = page.locator(`figure[data-diagram="${BESIDE}"]`);
  const stage = fig.locator(".dg-stage");
  const cols = await stage.evaluate(
    (el) => getComputedStyle(el).gridTemplateColumns.split(" ").length,
  );
  expect(cols).toBe(2);
  const steps = fig.locator("[data-dg-step]");
  const second = steps.nth(1);
  await second.evaluate((el) => {
    const r = el.getBoundingClientRect();
    window.scrollBy(0, r.top + r.height / 2 - window.innerHeight / 2);
  });
  await expect(second).toHaveClass(/is-on/);
  const ids = (await second.getAttribute("data-dg-ids"))?.split(",") ?? [];
  const svg = visibleSvg(page);
  for (const id of ids)
    await expect(svg.locator(`.dg-node[data-node="${id}"]`)).toHaveClass(
      /is-on/,
    );
  await steps
    .first()
    .evaluate((el) =>
      window.scrollTo(
        0,
        el.getBoundingClientRect().top + window.scrollY - window.innerHeight,
      ),
    );
  await expect(page.locator(".dg-dim")).toHaveCount(0);
});

test("packets show on phones and hide under reduced motion", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/work/${BESIDE}`);
  const packets = visibleSvg(page).locator(".dg-packets");
  await expect(packets).toHaveCSS("display", /inline|block/);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(packets).toHaveCSS("display", "none");
});

test("the four home previews do not clash", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const ids = await page
    .locator("main svg.dg-svg [id]")
    .evaluateAll((els) => els.map((e) => e.id));
  expect(ids.length).toBeGreaterThan(0);
  expect(new Set(ids).size).toBe(ids.length);
  const preview = page.locator("main [data-dg-preview]").first();
  const svg = preview.locator("svg.dg-svg").locator("visible=true").first();
  await svg.scrollIntoViewIfNeeded();
  await svg.locator(".dg-node[data-hover]").first().hover();
  await expect(preview.locator(".dg-note")).toBeVisible();
  await expect(page.locator("main .dg-note:visible")).toHaveCount(1);
});

test("returning to a cached page does not stack notes", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`/work/${BESIDE}`);
  await page.locator('a[href="/"]').first().click();
  await page.waitForURL("**/");
  await page.goBack();
  await page.waitForURL(`**/work/${BESIDE}`);
  const svg = visibleSvg(page);
  await svg.scrollIntoViewIfNeeded();
  await svg.locator(".dg-node[data-hover]").first().hover();
  await expect(
    page.locator(`figure[data-diagram="${BESIDE}"] .dg-note:visible`),
  ).toHaveCount(1);
  await expect(
    page.locator(`figure[data-diagram="${BESIDE}"] .dg-note`),
  ).toHaveCount(1);
});

test("no ELK in client chunks", () => {
  const dir = join(process.cwd(), ".next/static");
  const files: string[] = [];
  const walk = (d: string) => {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (p.endsWith(".js")) files.push(p);
    }
  };
  walk(dir);
  expect(files.length).toBeGreaterThan(0);
  for (const f of files)
    expect(readFileSync(f, "utf8").includes("org.eclipse.elk"), f).toBe(false);
});
