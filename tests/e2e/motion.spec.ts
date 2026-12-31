import { expect, test } from "@playwright/test";
import { home, skills } from "../../src/content";
import { parseCount } from "../../src/lib/count";
import { flagships } from "../../src/lib/projects";
import { driverTabs } from "../../src/lib/stats";

const MARKER = "rich-motion-chunk";

test("lite tier at 390px never loads the rich chunk", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const jsUrls: string[] = [];
  page.on("response", (res) => {
    if (res.url().includes("/_next/static/") && res.url().endsWith(".js")) {
      jsUrls.push(res.url());
    }
  });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  expect(await page.evaluate(() => window.__richMotion)).toBeUndefined();
  // Positive control: JS was observed, so the empty result below is not vacuous.
  expect(jsUrls.length).toBeGreaterThan(0);
  const bodies = await Promise.all(
    jsUrls.map(async (u) => (await page.request.get(u)).text()),
  );
  expect(bodies.filter((b) => b.includes(MARKER))).toHaveLength(0);
});

test("lite tier at 390px never loads the rich chunk on /work or a case study", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const jsUrls: string[] = [];
  page.on("response", (res) => {
    if (res.url().includes("/_next/static/") && res.url().endsWith(".js")) {
      jsUrls.push(res.url());
    }
  });
  const slug = flagships()[0].slug;
  for (const path of ["/work", `/work/${slug}`]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    expect(await page.evaluate(() => window.__richMotion)).toBeUndefined();
  }
  // Positive control: JS was observed, so the empty result below is not vacuous.
  expect(jsUrls.length).toBeGreaterThan(0);
  const bodies = await Promise.all(
    [...new Set(jsUrls)].map(async (u) => (await page.request.get(u)).text()),
  );
  expect(bodies.filter((b) => b.includes(MARKER))).toHaveLength(0);
});

test("rich tier at 1440px loads and mounts the rich module", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const jsUrls: string[] = [];
  page.on("response", (res) => {
    if (res.url().includes("/_next/static/") && res.url().endsWith(".js")) {
      jsUrls.push(res.url());
    }
  });
  await page.goto("/");
  await page.waitForFunction(() => window.__richMotion === true);
  // Positive control: the marker really lives in a loaded chunk.
  const bodies = await Promise.all(
    jsUrls.map(async (u) => (await page.request.get(u)).text()),
  );
  expect(bodies.filter((b) => b.includes(MARKER))).toHaveLength(1);
  // The marker never touches the DOM.
  expect(
    await page.evaluate(() => document.documentElement.dataset.richChunk),
  ).toBeUndefined();
});

test("count-up animates then restores the exact server DOM", async ({
  page,
}) => {
  // Short viewport keeps the strip below the fold until we scroll to it.
  await page.setViewportSize({ width: 1440, height: 300 });
  await page.goto("/");
  await page.waitForFunction(() => window.__richMotion === true);
  const server = await page
    .locator("[data-count]")
    .evaluateAll((els) => els.map((e) => e.textContent ?? ""));
  expect(server).toContain("750M+");
  expect(server.some((t) => t.endsWith("yrs"))).toBe(true);
  expect(server.some((t) => t.endsWith("×"))).toBe(true);

  // Record evidence of animation as it happens.
  await page.evaluate(() => {
    const seen = { ariaHidden: false, srOnly: false, differs: false };
    (window as unknown as { __seen: typeof seen }).__seen = seen;
    const dd = [...document.querySelectorAll<HTMLElement>("[data-count]")];
    const finals = dd.map((e) => e.textContent);
    const check = () => {
      dd.forEach((e, i) => {
        // The moving number is hidden from screen readers; an inner sr-only span holds the final value.
        if (e.querySelector("[aria-hidden='true']")) seen.ariaHidden = true;
        if (e.querySelector(".sr-only")?.textContent === finals[i]) {
          seen.srOnly = true;
        }
        if (e.textContent !== finals[i]) seen.differs = true;
      });
    };
    new MutationObserver(check).observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
    });
  });
  await page.locator("[data-count]").first().scrollIntoViewIfNeeded();
  await page.waitForFunction(
    () =>
      (window as unknown as { __seen: { differs: boolean } }).__seen.differs,
    undefined,
    { timeout: 3000 },
  );
  const seen = await page.evaluate(
    () => (window as unknown as { __seen: Record<string, boolean> }).__seen,
  );
  expect(seen).toEqual({ ariaHidden: true, srOnly: true, differs: true });

  // After settling, the DOM equals the server DOM.
  await expect
    .poll(
      () =>
        page
          .locator("[data-count]")
          .evaluateAll((els) => els.map((e) => e.textContent ?? "")),
      { timeout: 4000 },
    )
    .toEqual(server);
  await page.waitForTimeout(300);
  expect(
    await page
      .locator("[data-count]")
      .evaluateAll((els) =>
        els.map((e) => [e.getAttribute("aria-hidden"), e.children.length]),
      ),
  ).toEqual(server.map(() => [null, 0]));
  await expect(page.locator("dl .sr-only")).toHaveCount(0);
});

test("client-side navigation back to home re-enhances it", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  // The 404 page shares the root layout (and its nav) with the home page.
  await page.goto("/no-such-route");
  await page.waitForLoadState("networkidle");
  // Nothing on the 404 opts in to motion, so the rich module never mounts there.
  expect(await page.evaluate(() => window.__richMotion)).toBeUndefined();
  await expect(page.locator("svg.hero-wire")).toHaveCount(0);
  await page.locator("header a[href='/']").first().click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("svg.hero-wire[data-wire-ready]")).toBeVisible();
  await page.waitForFunction(() => window.__richMotion === true);
  expect(
    await page.evaluate(
      () => document.documentElement.dataset.revealReady !== undefined,
    ),
  ).toBe(true);
  // Going away again tears the wire down and leaves nothing hidden.
  await page.goBack();
  await expect(page).toHaveURL(/no-such-route/);
  await expect(page.locator("svg.hero-wire[data-wire-ready]")).toHaveCount(0);
  await expect(page.locator("svg.hero-wire path[d]")).toHaveCount(0);
  expect(await page.evaluate(() => window.__richMotion)).toBeUndefined();
  expect(
    await page.evaluate(() => document.documentElement.dataset.revealReady),
  ).toBeUndefined();
});

test("hero wire exists on rich desktop, not overflowing at 900px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.waitForFunction(() => window.__richMotion === true);
  const wire = page.locator("svg.hero-wire");
  await expect(wire).toHaveCount(1);
  await expect(wire).toHaveAttribute("aria-hidden", "true");
  await expect(wire).toBeVisible();
  await expect(wire.locator("path")).toHaveAttribute("d", /^M/);
  await page.setViewportSize({ width: 900, height: 900 });
  await expect(wire).toBeHidden();
  const fits = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  );
  expect(fits).toBe(true);
});

test("lite tier has no visible wire and nothing hidden", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  // The decorative wire is server-rendered but stays hidden, empty and unfocusable.
  const wire = page.locator("svg.hero-wire");
  await expect(wire).toHaveCount(1);
  await expect(wire).toBeHidden();
  await expect(wire).toHaveAttribute("aria-hidden", "true");
  await expect(wire).toHaveAttribute("focusable", "false");
  expect(await wire.evaluate((e) => e.textContent)).toBe("");
  await expect(wire.locator("path[d]")).toHaveCount(0);
  const hidden = await page.evaluate(
    () =>
      [...document.querySelectorAll("[data-reveal]")].filter(
        (e) => getComputedStyle(e).opacity === "0",
      ).length,
  );
  expect(hidden).toBe(0);
});

test("revealed content ends fully visible when scrolled", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.waitForFunction(() => window.__richMotion === true);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(1800);
  const hidden = await page.evaluate(
    () =>
      [...document.querySelectorAll<HTMLElement>("[data-reveal]")].filter(
        (e) => {
          const r = e.getBoundingClientRect();
          const inView = r.top < innerHeight && r.bottom > 0;
          return inView && getComputedStyle(e).opacity !== "1";
        },
      ).length,
  );
  expect(hidden).toBe(0);
});

test("page works when the rich chunk is blocked", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/_next/static/**/*.js", async (route) => {
    const res = await route.fetch();
    const body = await res.text();
    if (body.includes(MARKER)) return route.abort();
    return route.fulfill({ response: res, body });
  });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  expect(await page.evaluate(() => window.__richMotion)).toBeUndefined();
  const steps = page.locator("#pipeline button");
  await steps.nth(2).click();
  await expect(steps.nth(2)).toHaveAttribute("aria-current", "step");
  expect(errors.filter((e) => !e.includes("Failed to load resource"))).toEqual(
    [],
  );
});

const panel = "#services [data-lift]";
const transformOf = (page: import("@playwright/test").Page) =>
  page
    .locator(panel)
    .first()
    .evaluate((e) => getComputedStyle(e).transform);

test("service panel lifts 3px on hover at 1440 and settles back", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.waitForFunction(() => window.__richMotion === true);
  await page.locator(panel).first().scrollIntoViewIfNeeded();
  // Let the entrance finish so we measure the hover, not the reveal.
  await expect.poll(() => transformOf(page), { timeout: 4000 }).toBe("none");
  await page.locator(panel).first().hover();
  await expect
    .poll(
      async () => {
        const t = await transformOf(page);
        const m = t.match(/matrix\(([^)]+)\)/);
        return m ? Number(m[1].split(",")[5]) : null;
      },
      { timeout: 3000 },
    )
    .toBeCloseTo(-3, 0);
  await page.mouse.move(2, 2);
  await expect.poll(() => transformOf(page), { timeout: 3000 }).toBe("none");
  expect(
    await page
      .locator(panel)
      .first()
      .evaluate((e) => e.style.transform),
  ).toBe("");
});

test("service panel never transforms on hover at 390 (lite tier)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.locator(panel).first().scrollIntoViewIfNeeded();
  await page.locator(panel).first().hover();
  await page.waitForTimeout(500);
  expect(await transformOf(page)).toBe("none");
});

test("bento tile spotlight follows the cursor and clears on unmount", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.waitForFunction(() => window.__richMotion === true);
  const tile = page.locator("[data-spotlight]").first();
  await tile.scrollIntoViewIfNeeded();
  // Measure once the entrance has settled, so the tile is not still sliding up.
  await expect
    .poll(
      () =>
        tile.evaluate(
          (e) => getComputedStyle(e.closest("[data-reveal]") ?? e).transform,
        ),
      { timeout: 4000 },
    )
    .toBe("none");
  const box = await tile.boundingBox();
  if (!box) throw new Error("no tile box");
  await page.mouse.move(box.x + 40, box.y + 30);
  await page.mouse.move(box.x + 60, box.y + 50);
  await expect
    .poll(() => tile.evaluate((e) => e.style.getPropertyValue("--spot-x")))
    .toBe("60px");
  expect(await tile.evaluate((e) => e.style.getPropertyValue("--spot-y"))).toBe(
    "50px",
  );
  // Still set while the cursor rests on the tile, right before the page goes away.
  expect(await tile.evaluate((e) => e.style.getPropertyValue("--spot-x"))).toBe(
    "60px",
  );
  // Leave: any home tile still in the DOM (hidden by the route cache) is back in server state.
  await page.locator("header a[href='/uses']").first().click();
  await expect(page).toHaveURL(/\/uses/);
  await expect
    .poll(() =>
      page
        .locator("[data-spotlight]")
        .evaluateAll((els) =>
          els
            .map((e) => (e as HTMLElement).style.getPropertyValue("--spot-x"))
            .filter(Boolean),
        ),
    )
    .toEqual([]);
  // Come back: the tiles end in server state (no stale spotlight vars) once their
  // entrance settles.
  await page.goBack();
  await page.waitForFunction(() => window.__richMotion === true);
  await expect
    .poll(
      () =>
        page
          .locator("[data-spotlight]")
          .first()
          .evaluate((e) => e.getAttribute("style")),
      { timeout: 4000 },
    )
    .toBeNull();
});

test("quick leave and re-enter keeps the card lifted", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.waitForFunction(() => window.__richMotion === true);
  const card = page.locator(panel).first();
  await card.scrollIntoViewIfNeeded();
  await expect.poll(() => transformOf(page), { timeout: 4000 }).toBe("none");
  const box = await card.boundingBox();
  if (!box) throw new Error("no card box");
  const inside = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await page.mouse.move(inside.x, inside.y);
  await page.waitForTimeout(300);
  // Leave, then re-enter before the leave animation finishes.
  // Delays straddle the 200ms leave animation so some re-entries land as it finishes.
  for (const delay of [40, 120, 170, 190, 200, 210, 230]) {
    await page.mouse.move(2, 2);
    await page.waitForTimeout(delay);
    await page.mouse.move(inside.x, inside.y);
    await page.waitForTimeout(150);
  }
  await page.waitForTimeout(600);
  expect(await card.evaluate((e) => e.hasAttribute("data-lifted"))).toBe(true);
  const t = await transformOf(page);
  expect(Number(t.match(/matrix\(([^)]+)\)/)?.[1].split(",")[5])).toBeCloseTo(
    -3,
    0,
  );
});

test("daily drivers: fast tab switching ends with the exact chip set", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.waitForFunction(() => window.__richMotion === true);
  const filters = page.locator("fieldset button");
  await filters.first().scrollIntoViewIfNeeded();
  const aiExpected = driverTabs(skills, home.dailyDrivers).ai;
  expect(aiExpected.length).toBeGreaterThan(0);
  for (const n of ["all", "frontend", "backend", "cloud", "ai"]) {
    await filters.filter({ hasText: new RegExp(`^${n}$`, "i") }).click();
  }
  await page.waitForTimeout(1000);
  await expect(page.locator("#drivers")).toHaveAttribute("data-tab", "ai");
  const data = await page.locator("#drivers [data-chip]").evaluateAll((els) =>
    els.map((e) => ({
      name: (e as HTMLElement).dataset.chip ?? "",
      style: e.getAttribute("style"),
    })),
  );
  expect(data).toHaveLength(aiExpected.length);
  expect(new Set(data.map((d) => d.name)).size).toBe(data.length);
  expect(data.map((d) => d.name).sort()).toEqual([...aiExpected].sort());
  expect(data.filter((d) => d.style?.match(/opacity|transform/))).toEqual([]);
});

test("process pipeline auto-advances, then stays put once the user picks", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.waitForFunction(() => window.__richMotion === true);
  const pipe = page.locator("#pipeline");
  await pipe.scrollIntoViewIfNeeded();
  // Proof autoplay is running: the step changes without any click.
  // The first tick lands at 3.5s; leave headroom for a slow chunk.
  await expect(pipe).not.toHaveAttribute("data-step", "0", { timeout: 7000 });
  const steps = page.locator("#pipeline button");
  await steps.nth(2).click();
  await expect(steps.nth(2)).toHaveAttribute("aria-current", "step");
  await page.waitForTimeout(8000);
  await expect(steps.nth(2)).toHaveAttribute("aria-current", "step");
  await expect(pipe).toHaveAttribute("data-step", "2");
  // The fill line sits at 2/(n-1) of its track via scaleX, and the packet has a position.
  const n = await steps.count();
  const scale = await page
    .locator("[data-pipeline-fill]")
    .evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).a);
  expect(scale).toBeCloseTo(2 / (n - 1), 2);
  expect(
    await page
      .locator("[data-pipeline-track]")
      .evaluate((e) => e.style.getPropertyValue("--packet-x")),
  ).toMatch(/px$/);
});

test("process pipeline does not advance at 390 (lite tier)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.locator("#pipeline").scrollIntoViewIfNeeded();
  await page.waitForTimeout(4500);
  await expect(page.locator("#pipeline")).toHaveAttribute("data-step", "0");
});

test("repeat visits with a cached rich chunk hydrate cleanly and stay enhanced", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.waitForFunction(() => window.__richMotion === true);
  for (let visit = 0; visit < 3; visit++) {
    await page.reload();
    await page.waitForFunction(() => window.__richMotion === true);
    // Not "networkidle": a router tree prefetch stays in flight for seconds after a reload
    // (on main too) and is cancelled; it is not what this test checks.
    await page.waitForLoadState("load");
    expect(errors).toEqual([]);
    await expect(page.locator("svg.hero-wire")).toHaveCount(1);
    await expect(page.locator("svg.hero-wire path")).toHaveAttribute("d", /^M/);
    await expect(page.locator("#pipeline")).toHaveAttribute(
      "data-pipeline-rich",
      "",
    );
    const card = page.locator(panel).first();
    await card.scrollIntoViewIfNeeded();
    await expect.poll(() => transformOf(page), { timeout: 4000 }).toBe("none");
    await card.hover();
    await expect(card).toHaveAttribute("data-lifted", "");
    await page.mouse.move(2, 2);
    await expect(card).not.toHaveAttribute("data-lifted", "");
    await page.evaluate(() => window.scrollTo(0, 0));
  }
});

/** Holds the rich chunk back by `ms`; `requested` resolves once the page asks for it (post-hydration). */
async function delayRichChunk(
  page: import("@playwright/test").Page,
  ms: number,
) {
  let onRequested = () => {};
  let onLoaded = () => {};
  const requested = new Promise<void>((r) => {
    onRequested = r;
  });
  const loaded = new Promise<void>((r) => {
    onLoaded = r;
  });
  await page.route("**/_next/static/**/*.js", async (route) => {
    const res = await route.fetch();
    const body = await res.text();
    if (!body.includes(MARKER)) return route.fulfill({ response: res, body });
    onRequested();
    await new Promise((r) => setTimeout(r, ms));
    await route.fulfill({ response: res, body });
    onLoaded();
  });
  return { requested, loaded };
}

test("a picked step survives scrolling the pipeline out of view and back", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.waitForFunction(() => window.__richMotion === true);
  const pipe = page.locator("#pipeline");
  await pipe.scrollIntoViewIfNeeded();
  // The first tick lands at 3.5s; leave headroom for a slow chunk.
  await expect(pipe).not.toHaveAttribute("data-step", "0", { timeout: 7000 });
  const steps = page.locator("#pipeline button");
  const current = Number(await pipe.getAttribute("data-step"));
  const pick = current === 1 ? 4 : 1;
  await steps.nth(pick).click();
  await expect(pipe).toHaveAttribute("data-step", String(pick));
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(800);
  await pipe.scrollIntoViewIfNeeded();
  await page.waitForTimeout(8000);
  await expect(pipe).toHaveAttribute("data-step", String(pick));
});

test("a step picked before the rich chunk arrives stops autoplay for good", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const chunk = await delayRichChunk(page, 2500);
  await page.goto("/", { waitUntil: "commit" });
  await chunk.requested;
  const pipe = page.locator("#pipeline");
  await page.locator("#pipeline button").nth(3).click();
  await expect(pipe).toHaveAttribute("data-step", "3");
  await chunk.loaded;
  await page.waitForFunction(() => window.__richMotion === true);
  await expect(pipe).toHaveAttribute("data-pipeline-rich", "");
  const seen = new Set<string | null>();
  for (let i = 0; i < 16; i++) {
    seen.add(await pipe.getAttribute("data-step"));
    await page.waitForTimeout(500);
  }
  expect([...seen]).toEqual(["3"]);
});

test("a rich chunk arriving after the failsafe never re-hides the strip", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const chunk = await delayRichChunk(page, 3000);
  await page.addInitScript(() => {
    const log = { shown: false, rehidden: false, recounted: false };
    (window as unknown as { __stripLog: typeof log }).__stripLog = log;
    const tick = () => {
      const card = document.querySelector<HTMLElement>("dl [data-reveal]");
      const dd = card?.querySelector<HTMLElement>("[data-count]");
      if (card && dd) {
        const o = Number(getComputedStyle(card).opacity);
        if (o === 1) log.shown = true;
        if (log.shown && o < 1) log.rehidden = true;
        if (log.shown && dd.textContent !== dd.dataset.count) {
          log.recounted = true;
        }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  const opacity = () =>
    page
      .locator("dl [data-reveal]")
      .first()
      .evaluate((e) => getComputedStyle(e).opacity);
  await page.goto("/", { waitUntil: "commit" });
  // The CSS failsafe shows the strip while the chunk is still held back.
  await expect.poll(opacity, { timeout: 2500 }).toBe("1");
  expect(await page.evaluate(() => window.__richMotion)).toBeUndefined();
  await chunk.loaded;
  await page.waitForFunction(() => window.__richMotion === true);
  await page.waitForTimeout(1500);
  expect(await opacity()).toBe("1");
  const log = await page.evaluate(
    () =>
      (window as unknown as { __stripLog: Record<string, boolean> }).__stripLog,
  );
  expect(log).toEqual({ shown: true, rehidden: false, recounted: false });
});

/** Collects page errors and console errors that point at a failed hydration (React #418). */
function trackHydrationErrors(page: import("@playwright/test").Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  return () => errors.filter((e) => /hydrat|#418/i.test(e));
}

/** Scrolls the visible page top to bottom so every entrance and count runs, then waits for them to settle. */
async function settleWholePage(page: import("@playwright/test").Page) {
  await page.evaluate(async () => {
    const step = innerHeight / 2;
    for (let y = 0; y <= document.documentElement.scrollHeight; y += step) {
      scrollTo({ top: y, behavior: "instant" });
      await new Promise((r) => setTimeout(r, 80));
    }
    scrollTo({ top: 0, behavior: "instant" });
  });
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const main = [...document.querySelectorAll("main")].find((m) =>
            m.checkVisibility(),
          );
          if (!main) return -1;
          const hidden = [
            ...main.querySelectorAll<HTMLElement>("[data-reveal]"),
          ].filter(
            (e) => e.checkVisibility() && getComputedStyle(e).opacity !== "1",
          ).length;
          const counting = [
            ...main.querySelectorAll<HTMLElement>("[data-count]"),
          ].filter((e) => e.textContent !== e.dataset.count).length;
          return hidden + counting;
        }),
      { timeout: 6000 },
    )
    .toBe(0);
}

/** Samples for 300ms that no entrance is hidden again and no number restarts its count. */
function sampleReplays(page: import("@playwright/test").Page) {
  return page.evaluate(
    () =>
      new Promise<string[]>((resolve) => {
        const seen = new Set<string>();
        const end = performance.now() + 300;
        const tick = () => {
          for (const e of document.querySelectorAll<HTMLElement>(
            "main [data-reveal]",
          )) {
            if (e.style.opacity === "0") {
              seen.add(`reveal: ${(e.textContent ?? "").slice(0, 40)}`);
            }
          }
          for (const e of document.querySelectorAll<HTMLElement>(
            "[data-count]",
          )) {
            if (e.textContent !== e.dataset.count) {
              seen.add(`count: ${e.dataset.count}`);
            }
          }
          if (performance.now() < end) requestAnimationFrame(tick);
          else resolve([...seen]);
        };
        tick();
      }),
  );
}

test("enhancers stay on the visible page across routes", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const hydration = trackHydrationErrors(page);
  await page.goto("/");
  await page.waitForFunction(() => window.__richMotion === true);
  await settleWholePage(page);

  await page.locator("header a[href='/work']").first().click();
  await expect(page).toHaveURL(/\/work$/);
  await expect(page.locator("main:visible h1")).toBeVisible();
  await page.waitForFunction(() => window.__richMotion === true);
  // Home is hidden in the DOM, so its wire is torn down and nothing re-lays it out.
  await expect(page.locator("svg.hero-wire[data-wire-ready]")).toHaveCount(0);
  const card = page.locator("main:visible [data-lift]").first();
  await card.hover();
  await expect(page.locator("main:visible [data-lifted]")).toHaveCount(1);
  await page.mouse.move(2, 2);

  await page.locator("header a[href='/']").first().click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("svg.hero-wire[data-wire-ready]")).toBeVisible();
  // No replay: for 300ms no entrance is hidden again and no number restarts its count.
  const replays = await sampleReplays(page);
  expect(replays).toEqual([]);
  expect(hydration()).toEqual([]);
});

test("case-study page enhances only itself", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const hydration = trackHydrationErrors(page);
  await page.goto("/work");
  await page.waitForFunction(() => window.__richMotion === true);
  // Record every number seen mid-count on the page we are about to open.
  await page.evaluate(() => {
    const seen = new Set<string>();
    (window as unknown as { __counted: Set<string> }).__counted = seen;
    new MutationObserver(() => {
      for (const e of document.querySelectorAll<HTMLElement>("[data-count]")) {
        if (e.textContent !== e.dataset.count) seen.add(e.dataset.count ?? "");
      }
    }).observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
    });
  });
  const link = page.locator("main:visible h3 a[href^='/work/']").first();
  const href = await link.getAttribute("href");
  if (!href) throw new Error("no flagship link");
  await link.click();
  await expect(page).toHaveURL(new RegExp(`${href}$`));
  const metrics = page.locator("main:visible [data-count]");
  await expect(metrics.first()).toBeVisible();
  await page.waitForFunction(() => window.__richMotion === true);
  await metrics.first().scrollIntoViewIfNeeded();

  const values = await metrics.evaluateAll((els) =>
    els.map((e) => (e as HTMLElement).dataset.count ?? ""),
  );
  const countable = [...new Set(values.filter((v) => parseCount(v)))].sort();
  expect(countable.length).toBeGreaterThan(0);
  await expect
    .poll(
      () =>
        page.evaluate(() =>
          [
            ...(window as unknown as { __counted: Set<string> }).__counted,
          ].sort(),
        ),
      { timeout: 4000 },
    )
    .toEqual(countable);
  // Every count ends on the exact server value.
  await expect
    .poll(
      () =>
        metrics.evaluateAll((els) =>
          els.map((e) => [e.textContent, e.getAttribute("aria-hidden")]),
        ),
      { timeout: 4000 },
    )
    .toEqual(values.map((v) => [v, null]));

  // Hidden cached pages (/work) are never touched.
  const leaks = await page.evaluate(() => {
    const main = [...document.querySelectorAll("main")].find((m) =>
      m.checkVisibility(),
    );
    return [...document.querySelectorAll<HTMLElement>("body *")]
      .filter(
        (e) =>
          !main?.contains(e) &&
          (e.hasAttribute("data-lifted") || e.style.transform !== ""),
      )
      .map((e) =>
        [...e.attributes]
          .filter((a) => a.name !== "class")
          .map((a) => `${a.name}=${a.value}`)
          .join(" "),
      );
  });
  expect(leaks).toEqual([]);
  expect(hydration()).toEqual([]);
});

test("home does not replay after / to /work to a case study and back", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const hydration = trackHydrationErrors(page);
  await page.goto("/");
  await page.waitForFunction(() => window.__richMotion === true);
  await settleWholePage(page);
  await page.locator("header a[href='/work']").first().click();
  await expect(page).toHaveURL(/\/work$/);
  const link = page.locator("main:visible h3 a[href^='/work/']").first();
  const href = await link.getAttribute("href");
  if (!href) throw new Error("no flagship link");
  await link.click();
  await expect(page).toHaveURL(new RegExp(`${href}$`));
  await expect(page.locator("main:visible [data-count]").first()).toBeVisible();
  await page.waitForFunction(() => window.__richMotion === true);
  await page.locator("header a[href='/']").first().click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("svg.hero-wire[data-wire-ready]")).toBeVisible();
  expect(await sampleReplays(page)).toEqual([]);
  expect(hydration()).toEqual([]);
});

test("the pipeline fill reaches the last step on phones", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const steps = page.locator("#pipeline button");
  await steps.last().scrollIntoViewIfNeeded();
  await steps.last().click();
  const track = page.locator("[data-pipeline-track]");
  const fill = page.locator("[data-pipeline-fill]");
  await expect
    .poll(async () => {
      const t = await track.boundingBox();
      const f = await fill.boundingBox();
      return t && f ? Math.round(f.x + f.width - (t.x + t.width)) : null;
    })
    .toBe(0);
});
