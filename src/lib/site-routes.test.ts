import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { resumes } from "@/content";
import { flagships } from "@/lib/projects";
import { machineRoutes, pageRoutes, robotsFor } from "./site-routes";

describe("pageRoutes", () => {
  it("lists every page route in order", () => {
    expect(pageRoutes()).toEqual([
      "/",
      "/work",
      ...flagships().map((p) => `/work/${p.slug}`),
      "/uses",
      "/blog",
      "/contact",
      "/resumes",
      ...resumes.map((v) => `/resumes/${v.id}`),
    ]);
  });

  it("lists the machine-readable files", () => {
    expect(machineRoutes).toEqual([
      "/resume.md",
      "/resume.json",
      "/llms.txt",
      "/llms-full.txt",
    ]);
  });
});

describe("sitemap", () => {
  it("lists every page as an absolute URL with no invented dates", () => {
    const entries = sitemap();
    expect(entries.map((e) => e.url)).toEqual(
      pageRoutes().map((r) =>
        r === "/" ? "https://aryansh.dev/" : `https://aryansh.dev${r}`,
      ),
    );
    expect(entries[0].priority).toBe(1);
    for (const e of entries) expect(e).not.toHaveProperty("lastModified");
  });
});

describe("robotsFor", () => {
  const allow = {
    rules: [{ userAgent: "*", allow: "/" }],
    sitemap: "https://aryansh.dev/sitemap.xml",
  };

  it("allows every crawler by default and in production", () => {
    expect(robotsFor(undefined)).toEqual(allow);
    expect(robotsFor("production")).toEqual(allow);
  });

  it("keeps crawlers off preview deployments", () => {
    expect(robotsFor("preview").rules).toEqual([
      { userAgent: "*", disallow: "/" },
    ]);
  });
});
