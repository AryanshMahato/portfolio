/**
 * Loads every route in both themes plus one client-side navigation, and prints each console error,
 * console warning and page error. Exits 1 if any appear.
 * Run against a running server: bun scripts/console-probe.ts [baseUrl]   (default http://localhost:3001)
 */
import { chromium, type Page } from "@playwright/test";
import { routes } from "../tests/e2e/routes";

const base = process.argv[2] ?? "http://localhost:3001";
const found: string[] = [];

function listen(page: Page, label: () => string) {
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning")
      found.push(`[${label()}] console.${m.type()}: ${m.text()}`);
  });
  page.on("pageerror", (e) =>
    found.push(`[${label()}] pageerror: ${e.message}`),
  );
}

async function settle(page: Page) {
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(1000);
}

const browser = await chromium.launch();
for (const theme of ["dark", "light"]) {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  await ctx.addInitScript((t) => {
    try {
      localStorage.setItem("theme", t);
    } catch {}
  }, theme);
  const page = await ctx.newPage();
  let where = "";
  listen(page, () => `${theme} ${where}`);
  for (const r of routes) {
    where = r;
    await page.goto(base + r);
    await settle(page);
  }
  // One client-side journey: home, the work index, a case study, back home.
  where = "client nav";
  await page.goto(base);
  await settle(page);
  await page.locator('a[href="/work"]').first().click();
  await page.waitForURL("**/work");
  await settle(page);
  await page.locator('main a[href^="/work/"]').first().click();
  await page.waitForURL("**/work/*");
  await settle(page);
  await page.locator('a[href="/"]').first().click();
  await page.waitForURL(`${base}/`);
  await settle(page);
  await ctx.close();
}
await browser.close();

for (const f of found) console.log(f);
console.log(`${found.length} console issues`);
process.exit(found.length ? 1 : 0);
