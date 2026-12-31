import { expect, test } from "@playwright/test";
import { home } from "../../src/content/home";
import { profile } from "../../src/content/profile";

test("home renders the headline as the only h1", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator("h1")).toHaveText(profile.headline);
});

test("home shows the subheadline, title tag and description from content", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByText(profile.subheadline, { exact: true }),
  ).toBeVisible();
  await expect(page).toHaveTitle(`${profile.name} | ${profile.title}`);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    profile.metaDescription,
  );
});

test("home has no blog feed and Experience is section 05", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#writing")).toHaveCount(0);
  await expect(page.locator("#experience")).toContainText(
    home.experienceEyebrow,
  );
  const html = await page.content();
  expect(html).not.toContain("cdn.hashnode.com");
  expect(html).not.toContain('href="/rss.xml"');
  expect(html).not.toContain('href="/#writing"');
});

test.describe("no-js", () => {
  test.use({ javaScriptEnabled: false });
  test("h1 is server-rendered", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toHaveText(profile.headline);
  });
});
