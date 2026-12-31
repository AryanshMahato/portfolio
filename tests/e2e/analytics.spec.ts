import { expect, type Page, test } from "@playwright/test";
import { contact } from "../../src/content/contact";
import { resumes } from "../../src/content/resumes";
import { HONEYPOT } from "../../src/lib/contact-fields";
import { flagships } from "../../src/lib/projects";
import { routes } from "./routes";

type Call = [string, Record<string, string> | undefined];

declare global {
  interface Window {
    __calls: Call[];
    __prevented: boolean[];
  }
}

/** Stands in for the Umami tracker (never loaded in tests) and records what it receives. */
async function stubTracker(page: Page) {
  await page.addInitScript(() => {
    window.__calls = [];
    window.__prevented = [];
    window.umami = {
      track: (name: string, data?: Record<string, string>) => {
        window.__calls.push([name, data]);
      },
    };
    window.addEventListener("click", (e) =>
      window.__prevented.push(e.defaultPrevented),
    );
  });
}

/** Recorded events, minus scroll depth (scrolling to a footer link fires it too). */
const calls = (page: Page) =>
  page.evaluate(() => window.__calls.filter(([n]) => n !== "scroll-depth"));
const allCalls = (page: Page) => page.evaluate(() => window.__calls);

test("no tracker script and no /_a requests on any page", async ({ page }) => {
  const hits: string[] = [];
  page.on("request", (r) => {
    if (new URL(r.url()).pathname.startsWith("/_a/")) hits.push(r.url());
  });
  for (const route of routes) {
    await page.goto(route);
    await expect(page.locator('script[src*="/_a/"]')).toHaveCount(0);
  }
  expect(hits).toEqual([]);
});

test("?notrack=1 turns counting off and ?notrack=0 back on", async ({
  page,
}) => {
  const flag = () =>
    page.evaluate(() => localStorage.getItem("umami.disabled"));
  await page.goto("/?notrack=1");
  await expect.poll(flag).toBe("1");
  await page.goto("/work");
  expect(await flag()).toBe("1");
  await page.goto("/?notrack=0");
  await expect.poll(flag).toBeNull();
});

test("a tagged click with no tracker logs nothing", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => {
    const b = document.createElement("button");
    b.dataset.track = "email-copy";
    b.textContent = "probe";
    document.body.append(b);
  });
  await page.getByRole("button", { name: "probe" }).click();
  await page.waitForTimeout(300);
  expect(errors).toEqual([]);
});

test("a tagged click reaches the tracker", async ({ page }) => {
  await stubTracker(page);
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => {
    const b = document.createElement("button");
    b.dataset.track = "cta-click";
    b.dataset.trackLabel = "t";
    b.innerHTML = "<span>probe</span>";
    document.body.append(b);
  });
  await page.getByText("probe").click();
  await expect.poll(() => calls(page)).toEqual([["cta-click", { label: "t" }]]);
});

const flagshipSlug = flagships()[0].slug;
const defaultVariant = resumes.find((v) => v.default)?.id;

test.describe("tagged links", () => {
  test.beforeEach(async ({ page }) => {
    await stubTracker(page);
  });

  test("hero buttons are counted", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    const download = page.waitForEvent("download");
    await page.getByRole("link", { name: /Download résumé/ }).click();
    await download;
    expect(await calls(page)).toEqual([
      ["resume-download", { variant: defaultVariant, format: "pdf" }],
    ]);
    await page
      .getByRole("link", { name: /Get in touch/ })
      .first()
      .click();
    await page.waitForURL("**/contact");
    // The click is counted before the client-side navigation (same document).
    expect(await calls(page)).toContainEqual([
      "cta-click",
      { label: "hero-contact" },
    ]);
  });

  test("résumé downloads are counted with variant and format", async ({
    page,
  }) => {
    await page.goto("/resumes");
    await page.waitForLoadState("networkidle");
    const download = page.waitForEvent("download");
    await page.getByRole("link", { name: "Download Word" }).first().click();
    await download;
    expect(await calls(page)).toEqual([
      ["resume-download", { variant: resumes[0].id, format: "docx" }],
    ]);
  });

  test("email links are counted by place and still open mail", async ({
    page,
  }) => {
    await page.goto("/contact");
    await page.waitForLoadState("networkidle");
    const link = page.locator('[data-email-card] a[href^="mailto:"]');
    await link.click();
    await expect(link).toHaveAttribute("href", /^mailto:/);
    expect(await calls(page)).toEqual([
      ["email-click", { place: "contact-card" }],
    ]);
    expect(await page.evaluate(() => window.__prevented)).toEqual([false]);
  });

  test("social links are counted by network and not held back", async ({
    page,
  }) => {
    await page.route("**/*linkedin.com/**", (r) =>
      r.fulfill({ status: 204, body: "" }),
    );
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await page
      .locator("footer")
      .getByRole("link", { name: "LinkedIn" })
      .click();
    expect(await calls(page)).toEqual([
      ["social-click", { network: "linkedin" }],
    ]);
    expect(await page.evaluate(() => window.__prevented)).toEqual([false]);
  });

  test("a click on the arrow inside a link counts", async ({ page }) => {
    await page.goto("/contact");
    await page.waitForLoadState("networkidle");
    await page.locator('[data-email-card] a[href^="mailto:"] span').click();
    expect(await calls(page)).toEqual([
      ["email-click", { place: "contact-card" }],
    ]);
  });
});

test.describe("events from code", () => {
  test.beforeEach(async ({ page }) => {
    await stubTracker(page);
  });

  test("theme switch is counted with the new theme", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Light theme" }).first().click();
    expect(await calls(page)).toEqual([["theme-toggle", { to: "light" }]]);
  });

  test("opening the command menu is counted", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await page.keyboard.press("Control+k");
    await expect(page.getByRole("dialog")).toBeVisible();
    expect((await calls(page)).map(([n]) => n)).toEqual(["command-menu"]);
  });

  test("copying the email is counted", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/contact");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: contact.card.copy }).click();
    await expect(page.getByText(contact.card.copied)).toBeVisible();
    expect((await calls(page)).map(([n]) => n)).toEqual(["email-copy"]);
  });

  async function fillContact(page: Page) {
    await page.goto("/contact");
    await expect(
      page.getByRole("button", { name: contact.send }),
    ).toBeEnabled();
    for (const label of [
      "Cloud Architecture",
      "Live, needs help",
      "As soon as possible",
      "A short review",
    ])
      await page.locator("label", { hasText: label }).click();
    await page.getByLabel(contact.labels.name).fill("Test Visitor");
    await page.getByLabel(contact.labels.email).fill("visitor@example.com");
    await page.waitForTimeout(3200);
  }

  test("a sent contact form is counted with the four choices only", async ({
    page,
  }) => {
    await fillContact(page);
    // The test server has no email key; the hidden bot field takes the silent "sent" path.
    await page
      .locator(`input[name="${HONEYPOT}"]`)
      .evaluate((i: HTMLInputElement) => {
        i.value = "x";
      });
    await page.getByRole("button", { name: contact.send }).click();
    await expect(page.getByText(contact.success.title)).toBeVisible();
    const sent = (await calls(page)).filter(([n]) => n === "contact-sent");
    expect(sent).toHaveLength(1);
    expect(Object.keys(sent[0][1] ?? {}).sort()).toEqual([
      "engagement",
      "service",
      "stage",
      "timeline",
    ]);
    expect(sent[0][1]?.service).toBe("Cloud Architecture");
  });

  test("a failed contact form is counted with the reason", async ({ page }) => {
    await fillContact(page);
    await page.route("**/contact", (route) =>
      route.request().method() === "POST"
        ? route.fulfill({ status: 429, body: "Too Many Requests" })
        : route.continue(),
    );
    await page.getByRole("button", { name: contact.send }).click();
    await expect(page.locator("form").getByRole("alert")).toBeVisible();
    expect(await calls(page)).toContainEqual([
      "contact-failed",
      { reason: "limit" },
    ]);
  });

  test("scroll depth fires once per threshold", async ({ page }) => {
    await page.goto(`/work/${flagshipSlug}`);
    await page.waitForLoadState("networkidle");
    for (let i = 0; i < 2; i++) {
      await page.evaluate(() =>
        window.scrollTo({
          top: document.documentElement.scrollHeight,
          behavior: "instant",
        }),
      );
      await page.waitForTimeout(300);
    }
    const depths = (await allCalls(page))
      .filter(([n]) => n === "scroll-depth")
      .map(([, d]) => d?.depth);
    expect(depths).toEqual(["50", "90"]);
  });
});

test.describe("command menu actions", () => {
  test.beforeEach(async ({ page }) => {
    await stubTracker(page);
  });

  async function runCommand(page: Page, label: string) {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await page.keyboard.press("Control+k");
    await page.getByRole("option", { name: label, exact: true }).click();
  }

  test("copying the email from ⌘K is counted", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await runCommand(page, "Copy email address");
    await expect(page.getByText("Email copied")).toBeVisible();
    expect((await calls(page)).map(([n]) => n)).toContain("email-copy");
  });

  test("a social link from ⌘K is counted by network", async ({ page }) => {
    await page.route("**/*linkedin.com/**", (r) =>
      r.fulfill({ status: 204, body: "" }),
    );
    await runCommand(page, "LinkedIn");
    expect(await calls(page)).toContainEqual([
      "social-click",
      { network: "linkedin" },
    ]);
  });

  test("the résumé download from ⌘K is counted", async ({ page }) => {
    await runCommand(page, "Download résumé");
    await expect
      .poll(() => calls(page))
      .toContainEqual([
        "resume-download",
        { variant: defaultVariant, format: "pdf" },
      ]);
  });
});
