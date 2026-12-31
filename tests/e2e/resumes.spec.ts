import { expect, test } from "@playwright/test";
import { profile } from "../../src/content/profile";
import { resumes } from "../../src/content/resumes";
import { TEST_RESUME_PHONE } from "../test-phone";

const digits = TEST_RESUME_PHONE.replace(/\D/g, "");
const docx = (name: string) => name.replace(/\.pdf$/, ".docx");

test("lists three résumés, Polyglot first", async ({ page }) => {
  await page.goto("/resumes");
  await expect(page.locator("h1")).toHaveText("Résumés");
  const cards = page.locator("[data-resume]");
  await expect(cards).toHaveCount(resumes.length);
  await expect(cards.first()).toHaveAttribute("data-resume", "polyglot");
  for (const v of resumes) {
    const card = page.locator(`[data-resume="${v.id}"]`);
    await expect(card.getByRole("link", { name: "View" })).toHaveAttribute(
      "href",
      `/resumes/${v.id}`,
    );
    await expect(
      card.getByRole("link", { name: "Download PDF" }),
    ).toHaveAttribute("href", `/resumes/${v.id}.pdf`);
    await expect(
      card.getByRole("link", { name: "Download Word" }),
    ).toHaveAttribute("href", `/resumes/${v.id}.docx`);
  }
});

test.describe("no-js", () => {
  test.use({ javaScriptEnabled: false });
  for (const path of ["/resumes", ...resumes.map((v) => `/resumes/${v.id}`)])
    test(`${path} renders without JS and never shows the phone`, async ({
      page,
    }) => {
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1")).toBeVisible();
      const html = await page.content();
      expect(html).not.toContain(TEST_RESUME_PHONE);
      expect(html.replace(/\D/g, "")).not.toContain(digits);
    });

  test("a résumé page shows its bullets and downloads", async ({ page }) => {
    await page.goto("/resumes/go");
    await expect(page.locator("h1")).toHaveText(profile.name);
    await expect(page.getByText(/750 million records/).first()).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Download PDF" }),
    ).toHaveAttribute("href", "/resumes/go.pdf");
  });
});

test("downloads have the right type and name", async ({ request }) => {
  for (const v of resumes) {
    const pdf = await request.get(`/resumes/${v.id}.pdf`);
    expect(pdf.status()).toBe(200);
    expect(pdf.headers()["content-type"]).toContain("application/pdf");
    expect(pdf.headers()["content-disposition"]).toBe(
      `inline; filename="${v.fileName}"`,
    );
    const word = await request.get(`/resumes/${v.id}.docx`);
    expect(word.status()).toBe(200);
    expect(word.headers()["content-type"]).toContain(
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    );
    expect(word.headers()["content-disposition"]).toBe(
      `attachment; filename="${docx(v.fileName)}"`,
    );
  }
  const def = await request.get("/resume");
  expect(def.status()).toBe(200);
  expect(def.headers()["content-type"]).toContain("application/pdf");
  expect(def.headers()["content-disposition"]).toBe(
    'attachment; filename="Aryansh-Mahato-Resume.pdf"',
  );
});

test("the hero button downloads the Polyglot PDF", async ({ page }) => {
  await page.goto("/");
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: /Download résumé/ }).click();
  expect((await download).suggestedFilename()).toBe(
    "Aryansh-Mahato-Resume.pdf",
  );
});

test("unknown résumé is a real 404", async ({ request }) => {
  const res = await request.get("/resumes/nope");
  expect(res.status()).toBe(404);
  const file = await request.get("/resumes/nope.pdf");
  expect(file.status()).toBe(404);
});
