import { describe, expect, it } from "vitest";
import { home, projects, resumes, socials } from "@/content";
import { buildCommandItems, NAV_LINKS } from "@/lib/commands";

describe("NAV_LINKS", () => {
  it("lists the six site sections", () => {
    expect(NAV_LINKS.map((l) => l.href)).toEqual([
      "/",
      "/work",
      "/blog",
      "/uses",
      "/resumes",
      "/contact",
    ]);
  });
});

describe("buildCommandItems", () => {
  const items = buildCommandItems();
  const group = (g: string) => items.filter((i) => i.group === g);

  it("orders groups Go to, Projects, Actions, Elsewhere", () => {
    const order = [...new Set(items.map((i) => i.group))];
    expect(order).toEqual(["Go to", "Projects", "Actions", "Elsewhere"]);
  });

  it("goes to every page and home section", () => {
    const hrefs = group("Go to").map((i) => i.href);
    for (const l of NAV_LINKS) expect(hrefs).toContain(l.href);
    for (const h of ["/#work", "/#process", "/#services", "/#experience"])
      expect(hrefs).toContain(h);
    // The home blog section is gone until the new blog lands.
    expect(hrefs).not.toContain("/#writing");
  });

  it("lists the featured projects by title", () => {
    const titles = home.featured.map(
      (slug) => projects.find((p) => p.slug === slug)?.title,
    );
    expect(group("Projects").map((i) => i.label)).toEqual(titles);
    expect(group("Projects").map((i) => i.href)).toEqual(
      home.featured.map((slug) => `/work/${slug}`),
    );
  });

  it("offers copy email, toggle theme and résumé download", () => {
    const a = group("Actions");
    expect(a.map((i) => i.action).filter(Boolean)).toEqual([
      "copy-email",
      "toggle-theme",
    ]);
    expect(a.some((i) => i.href === "/resume")).toBe(true);
  });

  it("links elsewhere to GitHub, LinkedIn, Hashnode and Credly", () => {
    const want = socials
      .filter((s) =>
        ["github", "linkedin", "hashnode", "credly"].includes(s.id),
      )
      .map((s) => s.url);
    expect(group("Elsewhere").map((i) => i.href)).toEqual(want);
  });

  it("has unique ids", () => {
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
  });
});

describe("command analytics", () => {
  const items = buildCommandItems();
  const byId = (id: string) => items.find((i) => i.id === id);

  it("counts the résumé download as the default PDF", () => {
    expect(byId("action:resume")?.track).toEqual({
      name: "resume-download",
      props: {
        variant: resumes.find((v) => v.default)?.id,
        format: "pdf",
      },
    });
  });

  it("counts the Elsewhere links as social clicks by network", () => {
    expect(byId("social:linkedin")?.track).toEqual({
      name: "social-click",
      props: { network: "linkedin" },
    });
    expect(byId("social:hashnode")?.track).toEqual({
      name: "social-click",
      props: { network: "old-blog" },
    });
  });
});
