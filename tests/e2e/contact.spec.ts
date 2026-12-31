import { expect, type Page, test } from "@playwright/test";
import { contact } from "../../src/content/contact";
import { home } from "../../src/content/home";

async function ready(page: Page) {
  await page.goto("/contact");
  // Send is enabled once the form has hydrated and stamped its start time.
  await expect(page.getByRole("button", { name: contact.send })).toBeEnabled();
}

/** Clicks a choice chip the way a person does: the radio itself is visually hidden. */
const pick = (page: Page, label: string) =>
  page.locator("label", { hasText: label }).click();

async function fillValid(page: Page) {
  await pick(page, "Cloud Architecture");
  await pick(page, "Live, needs help");
  await pick(page, "As soon as possible");
  await pick(page, "A short review");
  await page.getByLabel(contact.labels.name).fill("Test Visitor");
  await page.getByLabel(contact.labels.email).fill("visitor@example.com");
}

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("/contact renders every choice and the email link", async ({ page }) => {
    await page.goto("/contact");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      home.contact.title,
    );
    for (const legend of Object.values(contact.legends))
      await expect(page.getByRole("group", { name: legend })).toBeVisible();
    for (const s of contact.services)
      await expect(page.getByLabel(s, { exact: true })).toHaveCount(1);
    await expect(page.getByLabel("Technical Leadership")).toHaveCount(0);
    await expect(page.locator("[data-email-bar]")).toHaveAttribute(
      "href",
      "mailto:contact@aryansh.dev",
    );
  });
});

test.describe("desktop", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("the email card stays in view while the form scrolls", async ({
    page,
  }) => {
    await ready(page);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(page.locator("[data-email-bar]")).toBeInViewport();
    await expect(page.locator("[data-email-nudge]")).toBeHidden();
  });
});

test("the form reads as a form on load", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await ready(page);
  await expect(page.getByText(contact.formTitle)).toBeInViewport();
  await expect(
    page.locator("label", { hasText: contact.services[0] }),
  ).toBeInViewport();
});

test.describe("phone email options", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the card comes first and the bar waits", async ({ page }) => {
    await ready(page);
    await expect(page.locator("[data-email-card]")).toBeInViewport();
    await expect(page.locator("[data-email-nudge]")).toBeHidden();
  });

  test("the bar appears, with context, once the card scrolls away", async ({
    page,
  }) => {
    await ready(page);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const nudge = page.locator("[data-email-nudge]");
    await expect(nudge).toBeVisible();
    await expect(nudge).toContainText(contact.nudge.lead);
    await expect(
      nudge.locator('a[href="mailto:contact@aryansh.dev"]'),
    ).toHaveCount(1);
  });
});

test.describe("phone bar and keyboard focus", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the bar never covers the control that just got focus", async ({
    page,
  }) => {
    await ready(page);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const nudge = page.locator("[data-email-nudge]");
    await expect(nudge).toBeVisible();
    // Bring a chip to the bottom edge the way the browser does for a newly focused control.
    const chip = page.locator("label", {
      hasText: contact.engagements[0].label,
    });
    await chip.evaluate((el) =>
      el.scrollIntoView({ block: "end", behavior: "instant" }),
    );
    const chipBox = await chip.boundingBox();
    const barBox = await nudge.boundingBox();
    expect(chipBox && barBox).toBeTruthy();
    if (!chipBox || !barBox) return;
    expect(chipBox.y + chipBox.height).toBeLessThanOrEqual(barBox.y);
  });
});

test.describe("copy address", () => {
  test("says when the address is copied", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await ready(page);
    await page.getByRole("button", { name: contact.card.copy }).click();
    await expect(
      page.getByRole("status").filter({ hasText: contact.card.copied }),
    ).toBeVisible();
  });

  test("says so when copying is not possible", async ({ page }) => {
    await page.addInitScript(() =>
      Object.defineProperty(navigator, "clipboard", { value: undefined }),
    );
    await ready(page);
    await page.getByRole("button", { name: contact.card.copy }).click();
    await expect(
      page.getByRole("status").filter({ hasText: contact.card.copyFailed }),
    ).toBeVisible();
  });
});

test.describe("time zone", () => {
  test.use({ timezoneId: "Europe/Berlin" });

  test("is pre-filled from the browser", async ({ page }) => {
    await ready(page);
    await expect(page.getByLabel(contact.labels.timezone)).toHaveValue(
      "Europe/Berlin",
    );
  });
});

test("sending nothing shows what is missing", async ({ page }) => {
  await ready(page);
  await page.waitForTimeout(3200);
  await page.getByRole("button", { name: contact.send }).click();
  await expect(page.getByText(contact.errors.required)).toHaveCount(4);
  await expect(page.getByText(contact.errors.name)).toBeVisible();
  await expect(page.getByText(contact.errors.email)).toBeVisible();
});

test("a send that fails says so and keeps the answers", async ({ page }) => {
  // The e2e server has no Resend key: a real send would show the success message instead.
  await ready(page);
  await fillValid(page);
  await page.waitForTimeout(3200);
  await page.getByRole("button", { name: contact.send }).click();
  const alert = page.locator("form").getByRole("alert");
  await expect(alert).toContainText(contact.errors.error);
  await expect(alert.locator('a[href^="mailto:"]')).toHaveCount(1);
  await expect(page.getByLabel(contact.labels.name)).toHaveValue(
    "Test Visitor",
  );
  await expect(page.getByLabel("Cloud Architecture")).toBeChecked();
});

test("a rate limit says so and points to email", async ({ page }) => {
  await ready(page);
  await page.route("**/contact", (route) =>
    route.request().method() === "POST"
      ? route.fulfill({ status: 429, body: "Too Many Requests" })
      : route.continue(),
  );
  await fillValid(page);
  await page.waitForTimeout(3200);
  await page.getByRole("button", { name: contact.send }).click();
  const alert = page.locator("form").getByRole("alert");
  await expect(alert).toContainText(contact.errors.limit);
  await expect(alert.locator('a[href^="mailto:"]')).toHaveCount(1);
  await expect(page.getByLabel(contact.labels.name)).toHaveValue(
    "Test Visitor",
  );
});

test("arrow keys move between choices", async ({ page }) => {
  await ready(page);
  const first = page.getByLabel(contact.services[0], { exact: true });
  await first.focus();
  await page.keyboard.press("ArrowRight");
  await expect(
    page.getByLabel(contact.services[1], { exact: true }),
  ).toBeChecked();
});

test.describe("before the page has loaded its scripts", () => {
  test.use({ timezoneId: "Europe/Berlin" });

  test("answers typed early survive hydration", async ({ page }) => {
    // Slow the scripts so the person types before the form hydrates.
    await page.route("**/_next/static/chunks/**", async (route) => {
      await new Promise((r) => setTimeout(r, 1500));
      await route.continue();
    });
    await page.goto("/contact", { waitUntil: "domcontentloaded" });
    await page.getByLabel(contact.labels.name).fill("Early Bird");
    await pick(page, "Data & Scale");
    await expect(page.getByRole("button", { name: contact.send })).toBeEnabled({
      timeout: 20_000,
    });
    await expect(page.getByLabel(contact.labels.name)).toHaveValue(
      "Early Bird",
    );
    await expect(page.getByLabel("Data & Scale")).toBeChecked();
    await expect(page.getByLabel(contact.labels.timezone)).toHaveValue(
      "Europe/Berlin",
    );
  });
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the result of a send is brought into view", async ({ page }) => {
    await ready(page);
    await fillValid(page);
    await page.waitForTimeout(3200);
    await page.getByRole("button", { name: contact.send }).click();
    const alert = page.locator("form").getByRole("alert");
    await expect(alert).toBeInViewport();
    await expect(alert).toBeFocused();
  });

  test("the first missing answer is brought into view", async ({ page }) => {
    await ready(page);
    await page.getByLabel(contact.labels.name).fill("Only Name");
    await page.waitForTimeout(3200);
    await page.getByRole("button", { name: contact.send }).click();
    const first = page.getByLabel(contact.services[0], { exact: true });
    await expect(first).toBeFocused();
    await expect(
      page.getByText(contact.errors.required).first(),
    ).toBeInViewport();
  });
});

test("password managers are told to skip the hidden trap field", async ({
  page,
}) => {
  await page.goto("/contact");
  const trap = page.locator('input[tabindex="-1"]');
  await expect(trap).toHaveCount(1);
  for (const [attr, value] of [
    ["data-1p-ignore", ""],
    ["data-lpignore", "true"],
    ["data-bwignore", ""],
    ["data-form-type", "other"],
    ["autocomplete", "off"],
  ])
    await expect(trap).toHaveAttribute(attr, value);
  await expect(trap).not.toHaveAttribute("name", "website");
});
