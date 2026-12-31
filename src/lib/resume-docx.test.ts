import JSZip from "jszip";
import mammoth from "mammoth";
import { beforeAll, describe, expect, it } from "vitest";
import { resumes } from "@/content";
import { findDiscretionLeaks } from "@/lib/discretion";
import { RESUME_HEADINGS, resolveResume, resumeVariant } from "@/lib/resume";
import { docxFileName, renderResumeDocx } from "@/lib/resume-docx";
import { normalize } from "@/lib/resume-text";
import { TEST_RESUME_PHONE } from "../../tests/test-phone";

const ids = resumes.map((v) => v.id);
const bufs = new Map<string, Buffer>();

beforeAll(async () => {
  for (const id of ids) bufs.set(id, await renderResumeDocx(id));
}, 60_000);

const rawText = async (buf: Buffer) =>
  (await mammoth.extractRawText({ buffer: buf })).value;
const documentXml = async (buf: Buffer) =>
  (await JSZip.loadAsync(buf)).file("word/document.xml")?.async("string") ?? "";

describe.each(ids)("%s Word file", (id) => {
  const doc = resolveResume(id, { includePhone: true });
  const buf = () => bufs.get(id) as Buffer;

  it("text extracts verbatim", async () => {
    const t = normalize(await rawText(buf()));
    const at = RESUME_HEADINGS.map((h) => t.indexOf(h));
    for (const i of at) expect(i).toBeGreaterThanOrEqual(0);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    const expected = [
      doc.name,
      doc.title,
      doc.summary,
      doc.contact.email,
      TEST_RESUME_PHONE,
      doc.contact.location,
      ...doc.contact.links.map((l) => l.label),
      ...doc.experience.flatMap((e) => [
        `${e.role} | ${e.company} ${e.period}`,
        ...e.bullets,
      ]),
      ...doc.skills.flatMap((g) => g.items),
      ...doc.also.items,
      ...doc.certifications.map((c) => c.name),
      ...doc.projects.flatMap((p) => [p.title, p.line, p.link.label]),
      ...doc.achievements,
    ];
    for (const s of expected) expect(t, s).toContain(normalize(s));
  });

  it("headings use Heading styles", async () => {
    const xml = await documentXml(buf());
    const styled = xml.match(/<w:pStyle w:val="Heading1"\/>/g) ?? [];
    expect(styled.length).toBe(RESUME_HEADINGS.length);
  });

  it("bullets are real Word lists", async () => {
    const xml = await documentXml(buf());
    const listItems = xml.match(/<w:numPr>/g) ?? [];
    const bullets =
      doc.experience.flatMap((e) => e.bullets).length + doc.achievements.length;
    expect(listItems.length).toBe(bullets);
  });

  it("no tables, images, headers or footers", async () => {
    const zip = await JSZip.loadAsync(buf());
    const xml = await documentXml(buf());
    expect(xml).not.toContain("<w:tbl");
    expect(xml).not.toContain("<w:drawing");
    expect(xml).not.toContain("<w:txbxContent");
    expect(
      Object.keys(zip.files).filter((f) => /word\/(header|footer)/.test(f)),
    ).toEqual([]);
  });

  it("no em dashes or discretion phrases", async () => {
    const t = await rawText(buf());
    expect(t).not.toContain("\u2014");
    expect(findDiscretionLeaks(t)).toEqual([]);
  });

  it("deterministic text and document", async () => {
    const again = await renderResumeDocx(id);
    expect(await rawText(again)).toBe(await rawText(buf()));
    const mask = (x: string) => x.replace(/r:id="[^"]*"/g, 'r:id=""');
    expect(mask(await documentXml(again))).toBe(mask(await documentXml(buf())));
  });
});

describe("Word layout", () => {
  const part = async (name: string) =>
    (await JSZip.loadAsync(bufs.get("polyglot") as Buffer))
      .file(name)
      ?.async("string") ?? "";

  it("dates reach the right margin", async () => {
    const xml = await part("word/document.xml");
    expect(xml).toContain('w:pos="10512"');
    expect(xml).not.toContain('w:pos="9026"');
  });

  it("body matches the PDF's density", async () => {
    const styles = await part("word/styles.xml");
    const defaults = styles.slice(0, styles.indexOf("</w:docDefaults>"));
    expect(defaults).toContain('<w:sz w:val="20"/>');
    expect(defaults).toContain('w:line="240"');
  });
});

it("names Word files after the PDF", () => {
  const go = resumeVariant("go");
  expect(go && docxFileName(go)).toBe("Aryansh-Mahato-Resume-Go.docx");
});
