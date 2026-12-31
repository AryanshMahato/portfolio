import { beforeAll, describe, expect, it } from "vitest";
import { experience, resumes } from "@/content";
import { findDiscretionLeaks } from "@/lib/discretion";
import { RESUME_HEADINGS, resolveResume } from "@/lib/resume";
import { renderResumePdf } from "@/lib/resume-pdf";
import { normalize, pdfPages, pdfTitle } from "@/lib/resume-text";
import { TEST_RESUME_PHONE } from "../../tests/test-phone";

const ids = resumes.map((v) => v.id);
const bufs = new Map<string, Buffer>();

beforeAll(async () => {
  for (const id of ids) bufs.set(id, await renderResumePdf(id));
}, 60_000);

describe.each(ids)("%s PDF", (id) => {
  const doc = resolveResume(id, { includePhone: true });
  const pages = () => pdfPages(bufs.get(id) as Buffer);
  const text = async () => normalize((await pages()).join("\n"));

  it("fits in at most 2 pages", async () => {
    const p = await pages();
    expect(p.length).toBeGreaterThan(0);
    expect(p.length).toBeLessThanOrEqual(2);
  });

  it("headings in order", async () => {
    const t = await text();
    const at = RESUME_HEADINGS.map((h) => t.indexOf(h));
    for (const i of at) expect(i).toBeGreaterThanOrEqual(0);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  it("bullets extract verbatim", async () => {
    const t = await text();
    const expected = [
      doc.name,
      doc.title,
      doc.summary,
      doc.contact.email,
      TEST_RESUME_PHONE,
      doc.contact.location,
      ...doc.contact.links.map((l) => l.label),
      ...doc.experience.flatMap((e) => [
        `${e.role} | ${e.company}`,
        e.period,
        ...e.bullets,
      ]),
      ...doc.skills.flatMap((g) => g.items),
      ...doc.also.items,
      ...doc.projects.flatMap((p) => [p.title, p.line, p.link.label]),
      ...doc.achievements,
    ];
    for (const s of expected) expect(t, s).toContain(normalize(s));
  });

  it("keeps a space between a company and its dates", async () => {
    const t = await text();
    for (const e of doc.experience)
      expect(t).toContain(`${e.company} ${e.period}`);
  });

  it("special characters survive", async () => {
    const t = await text();
    for (const s of [
      "AWS Certified Solutions Architect – Associate",
      "Claude Certified Architect",
      "C#",
      ".NET",
    ])
      expect(t).toContain(s);
  });

  it("no orphan heading", async () => {
    const p = await pages();
    const roles = experience.map((e) => e.role);
    for (const page of p.slice(0, -1)) {
      const lines = page
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
      const last = lines[lines.length - 1];
      expect(RESUME_HEADINGS as readonly string[]).not.toContain(last);
      for (const r of roles) expect(last.startsWith(`${r} |`)).toBe(false);
    }
  });

  it("no ligatures, em dashes or discretion phrases", async () => {
    const t = await text();
    expect(t).not.toMatch(/[\uFB00-\uFB06]/);
    expect(t).not.toContain("\u2014");
    expect(findDiscretionLeaks(t)).toEqual([]);
  });

  it("deterministic", async () => {
    const again = await renderResumePdf(id);
    expect(again.equals(bufs.get(id) as Buffer)).toBe(true);
  });
});

it("metadata title names the variant", async () => {
  expect(await pdfTitle(bufs.get("go") as Buffer)).toBe(
    "Aryansh Mahato, Tech Lead (Go) Résumé",
  );
  expect(await pdfTitle(bufs.get("backend-js") as Buffer)).toBe(
    "Aryansh Mahato, Tech Lead (Backend, JavaScript) Résumé",
  );
});
