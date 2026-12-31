import { describe, expect, it } from "vitest";
import { profile, services } from "@/content";
import { flagships } from "@/lib/projects";
import { resolveRecord } from "@/lib/record";
import { llmsFullTxt, llmsTxt } from "./llms";
import { resumeMarkdown } from "./resume-markdown";

describe("llmsTxt", () => {
  const txt = llmsTxt();

  it("opens with the name and a one-line summary", () => {
    expect(
      txt.startsWith(`# Aryansh Mahato\n\n> ${profile.metaDescription}`),
    ).toBe(true);
  });

  it("has its sections in order", () => {
    expect(txt.split("\n").filter((l) => l.startsWith("## "))).toEqual([
      "## Résumé",
      "## Work",
      "## Services",
      "## Pages",
      "## Contact",
    ]);
  });

  it("links every case study and names every service", () => {
    for (const p of flagships())
      expect(txt).toContain(`https://aryansh.dev/work/${p.slug}`);
    for (const s of services) expect(txt).toContain(s.title);
    expect(txt).toContain("https://aryansh.dev/contact");
  });
});

describe("llmsFullTxt", () => {
  const txt = llmsFullTxt();

  it("contains the whole résumé", () => {
    expect(txt).toContain(resumeMarkdown(resolveRecord()));
  });

  it("contains every case study's problem and hard parts", () => {
    for (const p of flagships()) {
      if (!p.caseStudy) continue;
      expect(txt).toContain(p.caseStudy.problem);
      for (const h of p.caseStudy.hardParts) expect(txt).toContain(h.title);
    }
  });
});
