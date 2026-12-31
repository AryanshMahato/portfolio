import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LIVE_SECTIONS, prefetchable } from "./routes";

describe("prefetchable", () => {
  it("is true for pages that exist and false for the rest", () => {
    for (const href of [
      "/",
      "/work",
      "/uses#ai",
      "/blog",
      "/resumes",
      "/contact",
    ])
      expect(prefetchable(href), href).toBe(true);
    // Case studies and résumé pages run the proxy on every request, prefetches included.
    for (const href of [
      "/work/some-case-study",
      "/resumes/go",
      "/resumes/go.pdf",
      "/resume",
      "mailto:a@b.c",
      "https://x.dev",
    ])
      expect(prefetchable(href), href).toBe(false);
  });

  it("knows every top-level page in src/app", () => {
    const pages = readdirSync("src/app", { withFileTypes: true })
      .filter(
        (d) =>
          d.isDirectory() && existsSync(join("src/app", d.name, "page.tsx")),
      )
      .map((d) => `/${d.name}`);
    expect([...LIVE_SECTIONS].sort()).toEqual(["/", ...pages].sort());
  });
});
