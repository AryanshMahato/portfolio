import { expect, test } from "@playwright/test";

test.describe("desktop", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("⌘K opens the palette, navigates, and Esc restores focus", async ({
    page,
  }) => {
    await page.goto("/");
    // The shortcut listener attaches on hydration.
    await page.waitForLoadState("networkidle");
    const trigger = page.getByRole("button", { name: "Open command menu" });
    await page.keyboard.press("Control+K");
    const input = page.getByPlaceholder("Type a command or search");
    await expect(input).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(input).toBeHidden();
    await expect(trigger).toBeFocused();
    await trigger.click();
    await input.fill("uses");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/uses$/);
  });

  test("footer links the machine-readable formats", async ({ page }) => {
    await page.goto("/");
    const footer = page.locator("footer");
    for (const href of ["/resume.md", "/resume.json", "/llms.txt"])
      await expect(footer.locator(`a[href="${href}"]`)).toHaveCount(1);
    await expect(footer.locator('a[href="/rss.xml"]')).toHaveCount(0);
  });
});

test.describe("phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("menu sheet lists the six links and closes on Esc", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.locator("nav[aria-label='Primary'] a[href='/work']").first(),
    ).toBeHidden();
    await page.getByRole("button", { name: "Open menu" }).click();
    const sheet = page.getByRole("dialog", { name: "Menu" });
    for (const href of ["/", "/work", "/blog", "/uses", "/resumes", "/contact"])
      await expect(sheet.locator(`a[href="${href}"]`)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
  });
});

test.describe("accessibility polish", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("the theme toggle says which theme is on", async ({ page }) => {
    await page.goto("/");
    const toggle = page.getByRole("button", { name: "Light theme" });
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
  });

  test("copying the email says so", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Open command menu" }).click();
    await page.getByPlaceholder("Type a command or search").fill("copy email");
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("status").filter({ hasText: "Email copied" }),
    ).toBeVisible();
  });

  test("footer headings are read without the slashes", async ({ page }) => {
    await page.goto("/");
    const footer = page.locator("footer");
    for (const name of ["site", "social", "machine-readable"])
      await expect(
        footer.getByRole("heading", { name, exact: true }),
      ).toHaveCount(1);
  });

  test("a step the visitor picks is announced", async ({ page }) => {
    await page.goto("/");
    const detail = page.locator("[data-pipeline-detail]").first();
    await expect(detail).not.toHaveAttribute("aria-live", "polite");
    await page.locator("#pipeline button").nth(2).click();
    await expect(detail).toHaveAttribute("aria-live", "polite");
  });

  test("the skills filter announces what it shows", async ({ page }) => {
    await page.goto("/");
    await page
      .locator("[data-drivers-filter] button", { hasText: "ai" })
      .click();
    const n = await page.locator("#drivers [data-chip]").count();
    await expect(page.locator("[data-drivers-status]")).toHaveText(
      `${n} ai skills`,
    );
    await expect(page.locator("[data-drivers-status]")).toHaveRole("status");
  });
});

test.describe("phone menu", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("tapping outside the sheet closes it", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();
    const sheet = page.getByRole("dialog", { name: "Menu" });
    await expect(sheet).toBeVisible();
    await page.mouse.click(10, 400);
    await expect(sheet).toBeHidden();
  });
});
