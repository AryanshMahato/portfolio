import { expect, type Locator, type Page, test } from "@playwright/test";
import { routes } from "./routes";

const cursorOf = (l: Locator) => l.evaluate((e) => getComputedStyle(e).cursor);

/** The resolved accent colour, as the browser serialises it in computed styles. */
const accentOf = (page: Page) =>
  page.evaluate(() => {
    const probe = document.createElement("span");
    probe.style.color = "var(--accent)";
    document.body.append(probe);
    const c = getComputedStyle(probe).color;
    probe.remove();
    return c;
  });

test.describe("affordances at 1440", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
  });

  test("buttons show a pointer cursor", async ({ page }) => {
    const buttons = [
      page.locator("[data-drivers-filter] button").first(),
      page.locator("#pipeline button").first(),
      page.getByRole("button", { name: "Open command menu" }),
      page.getByRole("button", { name: "Light theme" }).first(),
    ];
    for (const b of buttons) expect(await cursorOf(b)).toBe("pointer");
  });

  test("nav buttons share one height", async ({ page }) => {
    const h = async (name: string) =>
      (await page.getByRole("button", { name }).first().boundingBox())?.height;
    expect(await h("Open command menu")).toBe(36);
    expect(await h("Light theme")).toBe(36);
  });

  test("daily drivers tab and pipeline step react to hover", async ({
    page,
  }) => {
    const accent = await accentOf(page);
    const tab = page
      .locator('[data-drivers-filter] button[aria-pressed="false"]')
      .first();
    await tab.scrollIntoViewIfNeeded();
    await tab.hover();
    await expect
      .poll(() => tab.evaluate((e) => getComputedStyle(e).color))
      .toBe(accent);

    const square = page
      .locator("#pipeline button:not([aria-current]) b")
      .last();
    await square.scrollIntoViewIfNeeded();
    const before = await square.evaluate(
      (e) => getComputedStyle(e).borderColor,
    );
    await square.hover();
    await expect
      .poll(() => square.evaluate((e) => getComputedStyle(e).borderColor))
      .not.toBe(before);
  });
});

const card = (page: Page, title: string) =>
  page.locator("#services h3", { hasText: title }).locator("..");

test("service cards link only with a destination", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.locator('#services a[href="/work"]')).toHaveCount(4);
  await expect(page.locator('#services a[href="/uses#ai"]')).toHaveCount(1);
  const links = page.locator("#services a");
  await expect(links).toHaveCount(5);
  for (const l of await links.all())
    await expect(l).toHaveAttribute("data-lift");
  for (const title of ["Architecture & Code Review"]) {
    const c = card(page, title);
    expect(await c.evaluate((e) => e.tagName)).toBe("DIV");
    expect(await c.evaluate((e) => e.closest("a"))).toBeNull();
    await expect(c).not.toHaveAttribute("data-lift");
    expect(await cursorOf(c)).not.toBe("pointer");
  }
});

test("lite tier: linked card border turns accent on hover, static card does not", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const border = (l: Locator) =>
    l.evaluate((e) => getComputedStyle(e).borderTopColor);
  const linked = page.locator("#services a").first();
  await linked.scrollIntoViewIfNeeded();
  const before = await border(linked);
  await linked.hover();
  await expect.poll(() => border(linked)).not.toBe(before);

  const still = card(page, "Architecture & Code Review");
  await still.scrollIntoViewIfNeeded();
  const stillBefore = await border(still);
  await still.hover();
  await page.waitForTimeout(400);
  expect(await border(still)).toBe(stillBefore);
});

test("daily drivers chips link to docs", async ({ page }) => {
  await page.goto("/");
  const ts = page.locator('#drivers [data-chip="TypeScript"] a');
  await expect(ts).toHaveAttribute("target", "_blank");
  await expect(ts).toHaveAttribute("rel", "noreferrer");
  await expect(ts).toHaveAttribute("href", /^https:\/\//);

  await page.locator("[data-drivers-filter] button", { hasText: "ai" }).click();
  await expect(page.locator("#drivers")).toHaveAttribute("data-tab", "ai");
  const rag = page.locator('#drivers [data-chip="RAG"]');
  await expect(rag.locator("a")).toHaveCount(0);
  await expect(
    page.locator('#drivers [data-chip="Claude Code"] a'),
  ).toHaveCount(1);

  const bring = page
    .locator("h2", { hasText: "Architecture, delivery" })
    .locator("..");
  await expect(bring.locator("a")).toHaveCount(0);
});

for (const [platform, label] of [
  ["MacIntel", "⌘ K"],
  ["Win32", "Ctrl K"],
] as const) {
  test(`shortcut label reads ${label} on ${platform}`, async ({ page }) => {
    await page.addInitScript((p) => {
      Object.defineProperty(navigator, "platform", { get: () => p });
      Object.defineProperty(navigator, "userAgentData", {
        get: () => undefined,
      });
    }, platform);
    await page.goto("/");
    const trigger = page.getByRole("button", { name: "Open command menu" });
    await expect(trigger).toHaveAccessibleName("Open command menu");
    const shown = trigger.locator("[data-kbd]:visible");
    await expect(shown).toHaveCount(1);
    await expect(shown).toHaveText(label);
  });
}

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("shortcut label defaults to Ctrl K", async ({ page }) => {
    await page.goto("/");
    const trigger = page.getByRole("button", { name: "Open command menu" });
    const shown = trigger.locator("[data-kbd]:visible");
    await expect(shown).toHaveCount(1);
    await expect(shown).toHaveText("Ctrl K");
  });
});

test("core and regular docs chips both change on hover", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 900 });
  await page.goto("/");
  for (const name of ["TypeScript", "NestJS"]) {
    const chip = page.locator(`#drivers [data-chip="${name}"] a`);
    await chip.scrollIntoViewIfNeeded();
    const look = () =>
      chip.evaluate((e) => {
        const s = getComputedStyle(e);
        return `${s.color}|${s.borderColor}|${s.backgroundColor}`;
      });
    await page.mouse.move(1, 1);
    const before = await look();
    await chip.hover();
    await expect.poll(look).not.toBe(before);
  }
});

test("a completed pipeline step reacts to hover", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 900 });
  await page.goto("/");
  const steps = page.locator("#pipeline button");
  await steps.nth(3).click();
  const done = steps.nth(0).locator("b");
  const look = () =>
    done.evaluate((e) => {
      const s = getComputedStyle(e);
      return `${s.color}|${s.borderColor}|${s.backgroundColor}`;
    });
  await page.mouse.move(1, 1);
  const before = await look();
  await steps.nth(0).hover();
  await expect.poll(look).not.toBe(before);
});

test("docs chip links have descriptive names", async ({ page }) => {
  await page.goto("/");
  for (const name of ["Go", "TypeScript"]) {
    const a = page.locator(`#drivers [data-chip="${name}"] a`);
    await expect(a).toHaveAccessibleName(`${name} docs (opens in a new tab)`);
    expect((await a.innerText()).replace(/\s+/g, " ").trim()).toBe(
      `${name} docs (opens in a new tab)`,
    );
  }
});

test("the daily drivers filter comes before its chips, in focus order and on screen", async ({
  page,
}) => {
  await page.goto("/");
  const filter = page.locator("[data-drivers-filter]");
  const before = await filter.evaluate(
    (f) =>
      !!(
        f.compareDocumentPosition(document.getElementById("drivers") as Node) &
        Node.DOCUMENT_POSITION_FOLLOWING
      ),
  );
  expect(before).toBe(true);
  const fb = await filter.boundingBox();
  const cb = await page.locator("#drivers").boundingBox();
  expect(fb && cb && fb.y + fb.height <= cb.y).toBe(true);
});

test("static chips keep their logo colour on hover", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const chip = page
    .locator(".marquee span.inline-flex", { has: page.locator(".logo") })
    .first();
  await chip.scrollIntoViewIfNeeded();
  const logo = chip.locator(".logo");
  const color = () => logo.evaluate((e) => getComputedStyle(e).color);
  await page.mouse.move(1, 1);
  const before = await color();
  await chip.hover();
  await page.waitForTimeout(300);
  expect(await color()).toBe(before);
});

test("a new-tab docs link shows a focus outline from the keyboard", async ({
  page,
}) => {
  await page.goto("/");
  const ts = page.locator('#drivers [data-chip="TypeScript"] a');
  await ts.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(ts).toBeFocused();
  const outline = await ts.evaluate((e) => {
    const s = getComputedStyle(e);
    return `${s.outlineStyle} ${s.outlineWidth}`;
  });
  expect(outline).toBe("solid 2px");
});

for (const route of routes)
  test(`${route}: every new-tab link says so to screen readers`, async ({
    page,
  }) => {
    await page.goto(route);
    const names = await page
      .locator('a[target="_blank"]')
      .evaluateAll((as) => as.map((a) => a.textContent ?? ""));
    for (const n of names) expect(n).toContain("(opens in a new tab)");
  });

test("nav and footer labels stay separate words for text readers", async ({
  request,
}) => {
  const text = (await (await request.get("/")).text()).replace(/<[^>]+>/g, "");
  expect(text).not.toMatch(/homework|workblog|usesrésumés/);
});

test("links prefetch pages that exist and never planned ones", async ({
  page,
}) => {
  const prefetched: { url: string; status: number }[] = [];
  page.on("response", (r) => {
    const h = r.request().headers();
    if (h["next-router-prefetch"] || h.rsc)
      prefetched.push({ url: r.url(), status: r.status() });
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await expect
    .poll(() => prefetched.some((p) => new URL(p.url).pathname === "/work"))
    .toBe(true);
  expect(prefetched.filter((p) => p.status === 404)).toEqual([]);
  expect(
    prefetched.filter((p) => ["/resume"].includes(new URL(p.url).pathname)),
  ).toEqual([]);
});
