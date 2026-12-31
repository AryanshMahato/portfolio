import {
  Document,
  Font,
  Link,
  Page,
  renderToBuffer,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import type { ReactNode } from "react";
import type { ResumeVariant, ResumeVariantId } from "@/content";
import {
  RESUME_HEADINGS,
  type ResumeDocument,
  resolveResume,
  resumeVariant,
} from "@/lib/resume";

// A hyphenated keyword ("architec-ture") no longer matches an ATS filter: never split words.
Font.registerHyphenationCallback((word) => [word]);

/** Creation and modification date of every generated résumé, so a commit always gives the same bytes. */
export const RESUME_FIXED_DATE = new Date("2026-01-01T00:00:00Z");

const INK = "#111111";
const MUTED = "#444444";
const NAVY = "#1f3a5f";

const s = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 9.5,
    lineHeight: 1.3,
    color: INK,
    paddingTop: 34,
    paddingBottom: 34,
    paddingHorizontal: 43,
  },
  name: {
    fontFamily: "Helvetica-Bold",
    fontSize: 22,
    textAlign: "center",
    lineHeight: 1.1,
  },
  title: { fontSize: 11, color: NAVY, textAlign: "center", marginTop: 3 },
  contact: { textAlign: "center", color: MUTED, marginTop: 2 },
  link: { color: MUTED, textDecoration: "none" },
  heading: {
    fontFamily: "Helvetica-Bold",
    fontSize: 10.5,
    color: NAVY,
    borderBottomWidth: 0.75,
    borderBottomColor: NAVY,
    paddingBottom: 1.5,
    marginTop: 9,
    marginBottom: 4,
  },
  row: { flexDirection: "row", justifyContent: "space-between" },
  strong: { fontFamily: "Helvetica-Bold" },
  date: { color: MUTED, fontFamily: "Helvetica-Oblique" },
  entry: { marginTop: 4 },
  bullet: { flexDirection: "row", marginTop: 1.5, paddingLeft: 6 },
  dot: { width: 9 },
  bulletText: { flex: 1 },
  skill: { marginTop: 1.5 },
});

function Heading({ children }: { children: string }) {
  return (
    <Text style={s.heading} minPresenceAhead={36}>
      {children}
    </Text>
  );
}

function Bullet({ children }: { children: string }) {
  return (
    <View style={s.bullet} wrap={false}>
      <Text style={s.dot}>•</Text>
      <Text style={s.bulletText}>{children}</Text>
    </View>
  );
}

/** A bold left label and an italic right date; the space keeps them apart in extracted text. */
function EntryHeader({ left, right }: { left: ReactNode; right: string }) {
  return (
    <View style={s.row}>
      <Text style={s.strong}>{left} </Text>
      <Text style={s.date}>{right}</Text>
    </View>
  );
}

const [SUMMARY, SKILLS, EXPERIENCE, CERTIFICATIONS, PROJECTS, ACHIEVEMENTS] =
  RESUME_HEADINGS;

function ResumePdf({ doc, v }: { doc: ResumeDocument; v: ResumeVariant }) {
  const contact = [doc.contact.phone, doc.contact.email, doc.contact.location]
    .filter(Boolean)
    .join(" | ");
  return (
    <Document
      title={pdfTitle(doc.name, v)}
      author={doc.name}
      subject={doc.title}
      keywords={doc.skills
        .flatMap((g) => g.items)
        .slice(0, 12)
        .join(", ")}
      creator={doc.name}
      producer={doc.name}
      language="en"
      creationDate={RESUME_FIXED_DATE}
      modificationDate={RESUME_FIXED_DATE}
    >
      <Page size="LETTER" style={s.page}>
        <Text style={s.name}>{doc.name}</Text>
        <Text style={s.title}>{doc.title}</Text>
        <Text style={s.contact}>{contact}</Text>
        <Text style={s.contact}>
          {doc.contact.links.map((l, i) => (
            <Text key={l.url}>
              {i > 0 ? " | " : ""}
              <Link src={l.url} style={s.link}>
                {l.label}
              </Link>
            </Text>
          ))}
        </Text>

        <Heading>{SUMMARY}</Heading>
        <Text>{doc.summary}</Text>

        <Heading>{SKILLS}</Heading>
        {[
          ...doc.skills.map((g) => ({ label: g.group, items: g.items })),
          doc.also,
        ].map((row) => (
          <Text key={row.label} style={s.skill}>
            <Text style={s.strong}>{row.label}: </Text>
            {row.items.join(", ")}
          </Text>
        ))}

        <Heading>{EXPERIENCE}</Heading>
        {doc.experience.map((e) => (
          <View key={`${e.company}-${e.period}`} style={s.entry}>
            <View wrap={false}>
              <EntryHeader left={`${e.role} | ${e.company}`} right={e.period} />
              <Bullet>{e.bullets[0]}</Bullet>
            </View>
            {e.bullets.slice(1).map((b) => (
              <Bullet key={b}>{b}</Bullet>
            ))}
          </View>
        ))}

        <Heading>{CERTIFICATIONS}</Heading>
        {doc.certifications.map((c) => (
          <View key={c.name} style={s.entry} wrap={false}>
            <EntryHeader
              left={`${c.name} | ${c.issuer}`}
              right={String(c.year)}
            />
          </View>
        ))}

        <Heading>{PROJECTS}</Heading>
        {doc.projects.map((p) => (
          <View key={p.title} style={s.entry} wrap={false}>
            <EntryHeader left={`${p.title} | ${p.org}`} right={p.period} />
            <Text>{p.line}</Text>
            <Text style={{ color: MUTED }}>
              {p.tech.join(", ")} |{" "}
              <Link src={p.link.url} style={s.link}>
                {p.link.label}
              </Link>
            </Text>
          </View>
        ))}

        <Heading>{ACHIEVEMENTS}</Heading>
        {doc.achievements.map((a) => (
          <Bullet key={a}>{a}</Bullet>
        ))}
      </Page>
    </Document>
  );
}

/** "Aryansh Mahato, Tech Lead (Backend, JavaScript) Résumé". */
function pdfTitle(name: string, v: ResumeVariant): string {
  const focus = v.label.replace(/ \((.+)\)$/, ", $1");
  return `${name}, Tech Lead (${focus}) Résumé`;
}

/** The variant's PDF, phone included (PDF and Word only, never HTML). */
export async function renderResumePdf(id: ResumeVariantId): Promise<Buffer> {
  const v = resumeVariant(id);
  if (!v) throw new Error(`unknown résumé variant: ${id}`);
  const doc = resolveResume(id, { includePhone: true });
  return renderToBuffer(<ResumePdf doc={doc} v={v} />);
}
