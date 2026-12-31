import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  HeadingLevel,
  LevelFormat,
  Packer,
  Paragraph,
  type ParagraphChild,
  TabStopType,
  TextRun,
} from "docx";
import type { ResumeVariantId } from "@/content";
import {
  RESUME_HEADINGS,
  type ResumeLink,
  resolveResume,
  resumeVariant,
} from "@/lib/resume";

export { docxFileName } from "@/lib/resume-files";

const NAVY = "1F3A5F";
const MUTED = "444444";
const BULLETS = "resume-bullets";
/** Letter page with 0.6in margins, in twentieths of a point. */
const PAGE = { width: 12240, height: 15840 };
const MARGIN = 864;
/** The right tab stop for dates sits on the right margin. */
const TEXT_WIDTH = PAGE.width - 2 * MARGIN;

const heading = (text: string) =>
  new Paragraph({ text, heading: HeadingLevel.HEADING_1 });

const bullet = (text: string) =>
  new Paragraph({
    children: [new TextRun(text)],
    numbering: { reference: BULLETS, level: 0 },
  });

const link = (l: ResumeLink) =>
  new ExternalHyperlink({
    link: l.url,
    children: [new TextRun({ text: l.label, style: "Hyperlink" })],
  });

/** Bold label, then the date pushed right by a tab stop (a tab, not a table, so parsers read one line). */
const entry = (left: string, right: string) =>
  new Paragraph({
    tabStops: [{ type: TabStopType.RIGHT, position: TEXT_WIDTH }],
    spacing: { before: 100 },
    keepNext: true,
    children: [
      new TextRun({ text: left, bold: true }),
      new TextRun({ text: `\t${right}`, italics: true, color: MUTED }),
    ],
  });

const centered = (children: ParagraphChild[], after = 0) =>
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after },
    children,
  });

const [SUMMARY, SKILLS, EXPERIENCE, CERTIFICATIONS, PROJECTS, ACHIEVEMENTS] =
  RESUME_HEADINGS;

/** The variant's Word file, phone included (PDF and Word only, never HTML). */
export async function renderResumeDocx(id: ResumeVariantId): Promise<Buffer> {
  const v = resumeVariant(id);
  if (!v) throw new Error(`unknown résumé variant: ${id}`);
  const doc = resolveResume(id, { includePhone: true });
  const contact = [doc.contact.phone, doc.contact.email, doc.contact.location]
    .filter(Boolean)
    .join(" | ");
  const links: ParagraphChild[] = doc.contact.links.flatMap((l, i) =>
    i > 0 ? [new TextRun({ text: " | ", color: MUTED }), link(l)] : [link(l)],
  );

  const children: Paragraph[] = [
    centered([new TextRun({ text: doc.name, bold: true, size: 44 })]),
    centered([new TextRun({ text: doc.title, color: NAVY, size: 23 })]),
    centered([new TextRun({ text: contact, color: MUTED })]),
    centered(links, 80),
    heading(SUMMARY),
    new Paragraph(doc.summary),
    heading(SKILLS),
    ...[
      ...doc.skills.map((g) => ({ label: g.group, items: g.items })),
      doc.also,
    ].map(
      (row) =>
        new Paragraph({
          spacing: { after: 20 },
          children: [
            new TextRun({ text: `${row.label}: `, bold: true }),
            new TextRun(row.items.join(", ")),
          ],
        }),
    ),
    heading(EXPERIENCE),
    ...doc.experience.flatMap((e) => [
      entry(`${e.role} | ${e.company}`, e.period),
      ...e.bullets.map(bullet),
    ]),
    heading(CERTIFICATIONS),
    ...doc.certifications.map((c) =>
      entry(`${c.name} | ${c.issuer}`, String(c.year)),
    ),
    heading(PROJECTS),
    ...doc.projects.flatMap((p) => [
      entry(`${p.title} | ${p.org}`, p.period),
      new Paragraph({ keepNext: true, children: [new TextRun(p.line)] }),
      new Paragraph({
        children: [
          new TextRun({ text: `${p.tech.join(", ")} | `, color: MUTED }),
          link(p.link),
        ],
      }),
    ]),
    heading(ACHIEVEMENTS),
    ...doc.achievements.map(bullet),
  ];

  const word = new Document({
    creator: doc.name,
    lastModifiedBy: doc.name,
    title: `${doc.name}, Tech Lead (${v.label.replace(/ \((.+)\)$/, ", $1")}) Résumé`,
    subject: doc.title,
    keywords: doc.skills
      .flatMap((g) => g.items)
      .slice(0, 12)
      .join(", "),
    styles: {
      default: {
        document: {
          run: { font: "Calibri", size: 20, color: "111111" },
          paragraph: { spacing: { line: 240 } },
        },
        heading1: {
          run: { font: "Calibri", size: 23, bold: true, color: NAVY },
          paragraph: {
            spacing: { before: 160, after: 60 },
            keepNext: true,
            border: {
              bottom: {
                style: BorderStyle.SINGLE,
                size: 6,
                color: NAVY,
                space: 1,
              },
            },
          },
        },
      },
    },
    numbering: {
      config: [
        {
          reference: BULLETS,
          levels: [
            {
              level: 0,
              format: LevelFormat.BULLET,
              text: "•",
              alignment: AlignmentType.LEFT,
              style: { paragraph: { indent: { left: 360, hanging: 220 } } },
            },
          ],
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            size: PAGE,
            margin: {
              top: MARGIN,
              right: MARGIN,
              bottom: MARGIN,
              left: MARGIN,
            },
          },
        },
        children,
      },
    ],
  });
  return Packer.toBuffer(word);
}
