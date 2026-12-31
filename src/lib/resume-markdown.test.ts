import { describe, expect, it } from "vitest";
import { resolveRecord } from "@/lib/record";
import { escapeMarkdown, resumeMarkdown } from "./resume-markdown";

describe("escapeMarkdown", () => {
  it("escapes emphasis and link characters", () => {
    expect(escapeMarkdown("a*b_c [d]")).toBe("a\\*b\\_c \\[d\\]");
  });

  it("leaves a mid-line hash alone", () => {
    expect(escapeMarkdown("C#")).toBe("C#");
  });

  it("escapes a heading marker at line start", () => {
    expect(escapeMarkdown("# x")).toBe("\\# x");
  });
});

describe("resumeMarkdown", () => {
  const r = resolveRecord();
  const md = resumeMarkdown(r);

  it("starts with the name as the title", () => {
    expect(md.startsWith("# Aryansh Mahato\n")).toBe(true);
  });

  it("has the résumé headings in order, then downloads", () => {
    const headings = md.split("\n").filter((l) => l.startsWith("## "));
    expect(headings).toEqual([
      "## Summary",
      "## Skills",
      "## Experience",
      "## Certifications",
      "## Projects",
      "## Achievements",
      "## Downloads",
    ]);
  });

  it("renders every role and every bullet", () => {
    const lines = md.split("\n");
    for (const e of r.experience) {
      expect(lines).toContain(
        `### ${escapeMarkdown(e.role)}, ${escapeMarkdown(e.company)}`,
      );
      for (const b of e.bullets)
        expect(lines).toContain(`- ${escapeMarkdown(b)}`);
    }
  });

  it("renders one bold line per skill group", () => {
    for (const g of r.skills)
      expect(md).toContain(`**${escapeMarkdown(g.group)}:** `);
  });
});
