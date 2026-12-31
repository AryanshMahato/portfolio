import { describe, expect, it } from "vitest";
import { resolveRecord } from "@/lib/record";
import { jsonResume } from "./json-resume";

describe("jsonResume", () => {
  const r = resolveRecord();
  const j = jsonResume(r);

  it("declares the v1.0.0 schema", () => {
    expect(j.$schema).toBe(
      "https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json",
    );
  });

  it("fills basics from the record", () => {
    expect(j.basics.label).toBe(r.title);
    expect(j.basics.location).toEqual({ countryCode: "IN" });
    expect(j.basics.profiles.map((p) => p.network)).toEqual([
      "LinkedIn",
      "GitHub",
      "Credly",
    ]);
    expect(j.basics.profiles.map((p) => p.username)).toEqual([
      "aryansh-mahato-a4b33015a",
      "AryanshMahato",
      "aryansh-mahato",
    ]);
  });

  it("leaves the current role open-ended, with YYYY-MM dates", () => {
    expect(j.work[0].endDate).toBeUndefined();
    for (const w of j.work) {
      expect(w.startDate).toMatch(/^\d{4}-\d{2}$/);
      if (w.endDate) expect(w.endDate).toMatch(/^\d{4}-\d{2}$/);
    }
  });

  it("turns achievements into awards", () => {
    expect(j.awards[0]).toEqual({
      title: "Developer of the Quarter",
      awarder: "SourceFuse Technologies",
      date: "2025",
      summary: "Q4 2025",
    });
  });

  it("links and dates only flagship projects", () => {
    for (const p of r.projects) {
      const out = j.projects.find((x) => x.name === p.title);
      if (p.flagship) expect(out?.url).toBe(p.url);
      else {
        expect(out?.url).toBeUndefined();
        expect(out?.startDate).toBeUndefined();
      }
    }
  });

  it("has a stable meta block with no lastModified", () => {
    expect(j.meta).toEqual({
      canonical: "https://aryansh.dev/resume.json",
      version: "v1.0.0",
    });
  });
});
