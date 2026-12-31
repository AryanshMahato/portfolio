import { describe, expect, it } from "vitest";
import {
  changedPages,
  docxText,
  isDocx,
  isPdf,
  isReleaseTag,
  type LighthouseResult,
  previousReleaseTag,
  type ResumeFile,
  releaseNotes,
  resumeReport,
} from "./release";

const enc = (s: string) => new TextEncoder().encode(s);
const f = (variant: string, format: "pdf" | "docx"): ResumeFile => ({
  variant,
  format,
  path: `/resumes/${variant}.${format}`,
});

describe("isReleaseTag", () => {
  it("accepts dated tags, with a same-day suffix", () => {
    expect(isReleaseTag("release/2026-12-30")).toBe(true);
    expect(isReleaseTag("release/2026-12-30-2")).toBe(true);
  });

  it("rejects anything else", () => {
    for (const t of [
      "release/v1",
      "release-2026-12-30",
      "release/2026-12-30-",
      "release/26-12-30",
      "v1.0.0",
    ])
      expect(isReleaseTag(t)).toBe(false);
  });
});

describe("previousReleaseTag", () => {
  const tags = [
    "release/2026-12-30",
    "release/2026-12-30-2",
    "release/2026-12-30-10",
    "release/2027-01-02",
    "v1",
    "release/bad",
  ];

  it("finds the latest valid release tag before the current one", () => {
    expect(previousReleaseTag(tags, "release/2027-01-02")).toBe(
      "release/2026-12-30-10",
    );
    expect(previousReleaseTag(tags, "release/2026-12-30-10")).toBe(
      "release/2026-12-30-2",
    );
  });

  it("returns null for the first release", () => {
    expect(previousReleaseTag(tags, "release/2026-12-30")).toBeNull();
    expect(previousReleaseTag([], "release/2026-12-30")).toBeNull();
  });
});

describe("file sniffing", () => {
  it("recognises PDFs and Word files by their first bytes", () => {
    expect(isPdf(enc("%PDF-1.7\n..."))).toBe(true);
    expect(isPdf(enc("<!DOCTYPE html><html>"))).toBe(false);
    expect(isDocx(new Uint8Array([0x50, 0x4b, 0x03, 0x04, 1]))).toBe(true);
    expect(isDocx(enc("<html>"))).toBe(false);
  });
});

describe("docxText", () => {
  it("keeps paragraphs and tabs, drops tags, decodes entities", () => {
    expect(
      docxText(
        '<w:document><w:body><w:p><w:r><w:t>Tech Lead &amp; Architect</w:t></w:r></w:p><w:p><w:r><w:t xml:space="preserve">Go </w:t></w:r><w:r><w:tab/><w:t>AWS</w:t></w:r></w:p></w:body></w:document>',
      ),
    ).toBe("Tech Lead & Architect\nGo \tAWS");
  });
});

describe("changedPages", () => {
  it("lists the pages that differ, including added or removed ones", () => {
    expect(changedPages(["a", "b"], ["a", "b"])).toEqual([]);
    expect(changedPages(["a", "b"], ["a", "x"])).toEqual([2]);
    expect(changedPages(["a"], ["a", "b"])).toEqual([2]);
    expect(changedPages(["a", "b", "c"], ["a"])).toEqual([2, 3]);
  });
});

describe("resumeReport", () => {
  it("writes one line per file", () => {
    expect(
      resumeReport([
        { ...f("polyglot", "pdf"), status: "unchanged" },
        { ...f("go", "pdf"), status: "changed", pages: [1, 3] },
        { ...f("go", "docx"), status: "changed" },
        { ...f("backend-js", "pdf"), status: "new" },
      ]),
    ).toBe(
      "- `/resumes/polyglot.pdf`: unchanged\n- `/resumes/go.pdf`: **changed** (pages 1, 3)\n- `/resumes/go.docx`: **changed** (text diff attached)\n- `/resumes/backend-js.pdf`: new, nothing to compare",
    );
  });
});

describe("releaseNotes", () => {
  const scores = (n: number) => ({
    performance: n,
    accessibility: 100,
    "best-practices": 100,
    seo: 100,
  });
  const lighthouse: LighthouseResult[] = [
    { url: "https://stage.example.vercel.app/", scores: scores(100) },
    {
      url: "https://stage.example.vercel.app/work/telecom-ingestion-engine",
      scores: scores(100),
    },
  ];
  const base = {
    tag: "release/2027-01-02",
    mode: "staged" as const,
    stagedUrl: "https://stage.example.vercel.app",
    files: [f("polyglot", "pdf"), f("polyglot", "docx")],
    report: "- `/resumes/polyglot.pdf`: unchanged",
    lighthouse,
    commits: ["abc1234 feat: one", "def5678 fix: two"],
    previousTag: "release/2026-12-30",
  };

  it("links every résumé file on the staged URL and includes the report", () => {
    const n = releaseNotes(base);
    expect(n).toContain(
      "https://stage.example.vercel.app/resumes/polyglot.pdf",
    );
    expect(n).toContain(
      "https://stage.example.vercel.app/resumes/polyglot.docx",
    );
    expect(n).toContain(base.report);
  });

  it("tabulates Lighthouse per page", () => {
    const n = releaseNotes(base);
    expect(n).toContain("| / | 100 | 100 | 100 | 100 |");
    expect(n).toContain(
      "| /work/telecom-ingestion-engine | 100 | 100 | 100 | 100 |",
    );
    expect(n).not.toContain("Warning");
  });

  it("says the staged SEO score skips the noindex check", () => {
    expect(releaseNotes(base)).toContain(
      "SEO skips the crawlability check: Vercel marks every deployment URL noindex",
    );
  });

  it("warns when a score is below 95", () => {
    const n = releaseNotes({
      ...base,
      lighthouse: [
        { url: "https://stage.example.vercel.app/", scores: scores(94) },
      ],
    });
    expect(n).toContain("> **Warning:** Lighthouse is below 95");
  });

  it("says when Lighthouse did not run", () => {
    expect(releaseNotes({ ...base, lighthouse: [] })).toContain(
      "> **Warning:** Lighthouse did not report",
    );
  });

  it("lists the commits since the previous release, or says it is the first", () => {
    const n = releaseNotes(base);
    expect(n).toContain("Changes since release/2026-12-30");
    expect(n).toContain("- abc1234 feat: one");
    expect(n).toContain("- def5678 fix: two");
    expect(releaseNotes({ ...base, previousTag: null })).toContain(
      "First release",
    );
  });

  it("explains what Promote does in each mode", () => {
    expect(releaseNotes(base)).toContain(
      "Promote moves the domain without rebuilding",
    );
    expect(releaseNotes({ ...base, mode: "preview" })).toContain(
      "Promote rebuilds",
    );
  });

  it("ends with the two steps left and has no em dash", () => {
    const n = releaseNotes(base);
    expect(n).toMatch(/1\. Promote[\s\S]*2\. Publish[^\n]*\n?$/);
    expect(n).not.toContain("\u2014");
  });
});
