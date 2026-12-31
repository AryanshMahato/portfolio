import { expect, test } from "@playwright/test";
import { blogPage } from "../../src/content/blog";
import { socials } from "../../src/content/socials";

const oldPosts = socials.find((s) => s.id === "hashnode")?.url ?? "";

test("blog says writing is moving and links the old posts", async ({
  page,
}) => {
  expect(oldPosts).not.toBe("");
  await page.goto("/blog");
  await expect(page).toHaveTitle(new RegExp(`^${blogPage.metaTitle} `));
  await expect(page.locator("h1")).toHaveText(blogPage.title);
  const link = page.getByRole("link", { name: /blogs\.aryansh\.dev/ });
  await expect(link).toHaveAttribute("href", oldPosts);
  await expect(link).toHaveAttribute("target", "_blank");
});

test.describe("no-js", () => {
  test.use({ javaScriptEnabled: false });
  test("blog is server-rendered", async ({ page }) => {
    await page.goto("/blog");
    await expect(page.locator("h1")).toHaveText(blogPage.title);
    await expect(page.getByText(blogPage.intro)).toBeVisible();
  });
});
