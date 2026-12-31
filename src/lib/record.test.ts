import { describe, expect, it } from "vitest";
import { experience, resumes, skills } from "@/content";
import { otherProjects } from "@/lib/projects";
import { type ResumeDocument, resolveResume, skillLabel } from "@/lib/resume";
import { TEST_RESUME_PHONE } from "../../tests/test-phone";
import {
  RECORD_SKILL_GROUPS,
  recordGaps,
  resolveRecord,
  type SiteRecord,
} from "./record";

/** Variant rewrite text → the highlight's canonical text. */
function canonicalMap(): Map<string, string> {
  const map = new Map<string, string>();
  for (const e of experience)
    for (const h of e.highlights)
      for (const r of Object.values(h.rewrite ?? {})) if (r) map.set(r, h.text);
  return map;
}

const emptyDoc = (bullets: string[]): ResumeDocument => ({
  variant: "polyglot",
  name: "",
  title: "",
  contact: { email: "", location: "", links: [] },
  summary: "",
  skills: [],
  also: { label: "", items: [] },
  experience: [{ role: "r", company: "c", period: "p", bullets }],
  certifications: [],
  projects: [],
  achievements: [],
});

const recordWith = (bullets: string[]): SiteRecord => ({
  ...resolveRecord(),
  experience: [
    {
      role: "r",
      company: "c",
      start: "2020-01",
      end: null,
      period: "p",
      bullets,
    },
  ],
});

describe("resolveRecord", () => {
  it("never contradicts any résumé: every résumé fact is in the record", () => {
    const record = resolveRecord();
    for (const v of resumes)
      expect(
        recordGaps(
          resolveResume(v.id, { includePhone: false }),
          record,
          canonicalMap(),
        ),
        v.id,
      ).toEqual([]);
  });

  it("keeps every highlight in its canonical wording", () => {
    const bullets = resolveRecord().experience.flatMap((e) => e.bullets);
    for (const e of experience)
      for (const h of e.highlights) expect(bullets).toContain(h.text);
  });

  it("lists every skill exactly once", () => {
    const labels = resolveRecord().skills.flatMap((g) =>
      g.items.map((i) => i.label),
    );
    expect([...labels].sort()).toEqual(skills.map(skillLabel).sort());
    for (const s of skills) expect(RECORD_SKILL_GROUPS).toContain(s.group);
  });

  it("orders each group core, then proficient, then familiar", () => {
    const order = { core: 0, proficient: 1, familiar: 2 };
    for (const g of resolveRecord().skills) {
      const ranks = g.items.map((i) => order[i.level]);
      expect(ranks, g.group).toEqual([...ranks].sort((a, b) => a - b));
    }
  });

  it("includes card projects without a case-study link", () => {
    const { projects } = resolveRecord();
    for (const p of otherProjects()) {
      const r = projects.find((x) => x.slug === p.slug);
      expect(r?.flagship, p.slug).toBe(false);
      expect(r?.url, p.slug).toBeUndefined();
    }
    for (const r of projects.filter((x) => x.flagship))
      expect(r.url).toBe(`https://aryansh.dev/work/${r.slug}`);
  });

  it("never carries the phone number", () => {
    const json = JSON.stringify(resolveRecord());
    expect(json).not.toContain(TEST_RESUME_PHONE);
    expect(json.replace(/\D/g, "")).not.toContain(
      TEST_RESUME_PHONE.replace(/\D/g, ""),
    );
  });

  it("links every résumé download, then the résumés page", () => {
    expect(resolveRecord().downloads.map((d) => d.url)).toEqual([
      "https://aryansh.dev/resumes/polyglot.pdf",
      "https://aryansh.dev/resumes/go.pdf",
      "https://aryansh.dev/resumes/backend-js.pdf",
      "https://aryansh.dev/resumes/polyglot.docx",
      "https://aryansh.dev/resumes/go.docx",
      "https://aryansh.dev/resumes/backend-js.docx",
      "https://aryansh.dev/resumes",
    ]);
  });

  it("is deterministic", () => {
    expect(resolveRecord()).toEqual(resolveRecord());
  });
});

describe("recordGaps", () => {
  it("reports a résumé bullet the record lacks", () => {
    expect(recordGaps(emptyDoc(["X"]), recordWith([]), new Map())).toEqual([
      "experience: X",
    ]);
  });

  it("accepts a variant rewrite when the canonical text is in the record", () => {
    expect(
      recordGaps(emptyDoc(["R"]), recordWith(["C"]), new Map([["R", "C"]])),
    ).toEqual([]);
  });
});
