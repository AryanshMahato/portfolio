import { describe, expect, it } from "vitest";
import { experience, projects, resumes } from "@/content";
import { findDiscretionLeaks } from "@/lib/discretion";
import {
  defaultVariant,
  formatResumePeriod,
  RESUME_HEADINGS,
  resolveResume,
  resumeLead,
  resumeVariant,
} from "@/lib/resume";
import { resumePhone } from "@/lib/resume-phone";
import { collectStrings, findEmDashes } from "@/lib/typography";

const AI_PRODUCT =
  "Leading the architecture of a new, confidential AI-powered product at SourceFuse, from data design through to production delivery.";
const AI_WORKFLOW =
  "Brought AI-assisted engineering into the team's workflow: coding agents working from written plans, reusable skills and tests written first, with every change reviewed by an engineer.";

const ids = resumes.map((v) => v.id);
const sourcefuse = experience[0];

describe("resolveResume", () => {
  it("go leads SourceFuse with Go-tagged bullets", () => {
    const doc = resolveResume("go", { includePhone: false });
    const first = doc.experience[0].bullets[0];
    const h = sourcefuse.highlights.find(
      (x) => (x.rewrite?.go ?? x.text) === first,
    );
    expect(h?.tags).toContain("go");
  });

  it.each(ids)("%s has the AI bullets and every role", (id) => {
    const doc = resolveResume(id, { includePhone: false });
    expect(doc.experience[0].bullets).toEqual(
      expect.arrayContaining([AI_PRODUCT, AI_WORKFLOW]),
    );
    expect(doc.experience.map((e) => e.company)).toEqual(
      experience.map((e) => e.company),
    );
    for (const e of doc.experience) expect(e.bullets.length).toBeGreaterThan(0);
  });

  it("polyglot keeps every highlight in content order", () => {
    const doc = resolveResume("polyglot", { includePhone: false });
    expect(doc.experience.map((e) => e.bullets)).toEqual(
      experience.map((e) => e.highlights.map((h) => h.text)),
    );
  });

  it("also row is never empty and go shows TypeScript there", () => {
    for (const id of ids)
      expect(
        resolveResume(id, { includePhone: false }).also.items.length,
      ).toBeGreaterThan(0);
    const go = resolveResume("go", { includePhone: false });
    expect(go.also.label).toBe("Also");
    expect(go.also.items).toContain("TypeScript");
    expect(resolveResume("polyglot", { includePhone: false }).also.label).toBe(
      "Also familiar with",
    );
  });

  it.each(ids)("%s: no skill appears twice", (id) => {
    const doc = resolveResume(id, { includePhone: false });
    const all = [...doc.skills.flatMap((g) => g.items), ...doc.also.items];
    expect(new Set(all).size).toBe(all.length);
    for (const g of doc.skills) {
      expect(g.items.length).toBeGreaterThan(0);
      expect(g.items.length).toBeLessThanOrEqual(12);
    }
  });

  it("phone only when asked", () => {
    expect(
      resolveResume("go", { includePhone: false }).contact.phone,
    ).toBeUndefined();
    expect(resolveResume("go", { includePhone: true }).contact.phone).toBe(
      resumePhone(),
    );
  });

  it("no phone line when RESUME_PHONE is unset", () => {
    const saved = process.env.RESUME_PHONE;
    process.env.RESUME_PHONE = "";
    try {
      expect(
        resolveResume("go", { includePhone: true }).contact.phone,
      ).toBeUndefined();
    } finally {
      process.env.RESUME_PHONE = saved;
    }
  });

  it("periods use a spaced hyphen", () => {
    expect(formatResumePeriod("2022-12", null)).toBe("Dec 2022 - Present");
    expect(formatResumePeriod("2020-11", "2022-02")).toBe(
      "Nov 2020 - Feb 2022",
    );
    expect(
      resolveResume("polyglot", { includePhone: false }).experience[0].period,
    ).toBe("Dec 2022 - Present");
  });

  it("aliases render once", () => {
    const go = resolveResume("go", { includePhone: false });
    const langs = go.skills.find((g) => g.group === "Languages");
    expect(langs?.items[0]).toBe("Go (Golang)");
  });

  it("links are full text", () => {
    const doc = resolveResume("polyglot", { includePhone: false });
    expect(doc.contact.links.map((l) => l.label)).toEqual([
      "aryansh.dev",
      "linkedin.com/in/aryansh-mahato-a4b33015a",
      "github.com/AryanshMahato",
    ]);
    expect(doc.contact.location).toBe("India (IST, UTC+5:30)");
    for (const p of doc.projects)
      expect(p.link.label).toMatch(/^aryansh\.dev\/work\/[a-z0-9-]+$/);
  });

  it("projects follow the variant order and are flagships", () => {
    const go = resolveResume("go", { includePhone: false });
    expect(go.projects[0].title).toBe(
      projects.find((p) => p.slug === "telecom-ingestion-engine")?.title,
    );
  });

  it.each(ids)("%s has no em dash or discretion phrase", (id) => {
    const text = collectStrings(resolveResume(id, { includePhone: true })).join(
      "\n",
    );
    expect(findEmDashes(text)).toBe(0);
    expect(findDiscretionLeaks(text)).toEqual([]);
  });

  it("exposes headings, lookup and the default", () => {
    expect(RESUME_HEADINGS).toEqual([
      "SUMMARY",
      "SKILLS",
      "EXPERIENCE",
      "CERTIFICATIONS",
      "PROJECTS",
      "ACHIEVEMENTS",
    ]);
    expect(defaultVariant().id).toBe("polyglot");
    expect(resumeVariant("go")?.id).toBe("go");
    expect(resumeVariant("nope")).toBeUndefined();
  });
});

describe("bullet order", () => {
  it("go ranks Temporal and Kafka ahead of generic leadership bullets", () => {
    const b = resolveResume("go", { includePhone: false }).experience[0]
      .bullets;
    const at = (re: RegExp) => b.findIndex((x) => re.test(x));
    expect(at(/Temporal/)).toBeLessThan(at(/^Established team-wide/));
    expect(at(/Kafka/)).toBeLessThan(at(/^Established team-wide/));
    expect(at(/confidential AI-powered/)).toBeLessThan(at(/Temporal/));
  });
});

describe("resumeLead", () => {
  it("is the summary's first sentence", () => {
    const go = resumeVariant("go");
    expect(go && resumeLead(go)).toBe(
      "Tech Lead and backend engineer with 7+ years of experience, building high-throughput distributed systems in Go.",
    );
  });
});
