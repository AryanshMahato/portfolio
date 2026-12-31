import { blogPage, profile, services, socials, usesPage } from "@/content";
import { formatPeriod } from "@/lib/period";
import { flagships } from "@/lib/projects";
import { resolveRecord } from "@/lib/record";
import { resumeMarkdown } from "@/lib/resume-markdown";

const url = (path: string) => `${profile.url}${path}`;

function header(): string[] {
  return [
    `# ${profile.name}`,
    "",
    `> ${profile.metaDescription}`,
    "",
    ...profile.about.flatMap((p) => [p, ""]),
  ];
}

/** A curated map of the site for language models (llmstxt.org): served at /llms.txt. */
export function llmsTxt(): string {
  const r = resolveRecord();
  const social = (id: string) => socials.find((s) => s.id === id)?.url;
  const pdfs = r.downloads.filter((d) => d.url.endsWith(".pdf"));
  return [
    ...header(),
    "## Résumé",
    "",
    `- [Résumé (Markdown)](${url("/resume.md")}): the full record, every skill, role and project`,
    `- [Résumé (JSON Resume)](${url("/resume.json")}): the same record in JSON Resume v1.0.0`,
    `- [Full text](${url("/llms-full.txt")}): the résumé and every case study in one file`,
    ...pdfs.map((d) => `- [${d.label}](${d.url})`),
    `- [All résumés](${url("/resumes")}): every version as PDF and Word`,
    "",
    "## Work",
    "",
    ...flagships().map(
      (p) => `- [${p.title}](${url(`/work/${p.slug}`)}): ${p.summary}`,
    ),
    `- [All work](${url("/work")}): case studies and other projects`,
    "",
    "## Services",
    "",
    ...services.map((s) => `- ${s.title}: ${s.description}`),
    "",
    "## Pages",
    "",
    `- [Uses](${url("/uses")}): ${usesPage.metaDescription}`,
    `- [Blog](${url("/blog")}): ${blogPage.metaDescription}`,
    "",
    "## Contact",
    "",
    `- [Contact form](${url("/contact")}): a few choices, sent straight to my inbox`,
    `- Email: ${profile.email}`,
    ...(["linkedin", "github"] as const).flatMap((id) => {
      const u = social(id);
      const label = socials.find((s) => s.id === id)?.label;
      return u ? [`- [${label}](${u})`] : [];
    }),
    "",
  ].join("\n");
}

function caseStudies(): string[] {
  const out = ["## Case studies"];
  for (const p of flagships()) {
    const cs = p.caseStudy;
    if (!cs) continue;
    out.push(
      "",
      `### ${p.title}`,
      "",
      p.summary,
      "",
      `${[
        `Role: ${cs.role}`,
        `Period: ${formatPeriod(cs.period)}`,
        ...(cs.teamSize ? [`Team: ${cs.teamSize}`] : []),
        `Organisation: ${p.org}`,
      ].join(". ")}.`,
    );
    if (cs.metrics.length)
      out.push(
        "",
        `Metrics: ${cs.metrics.map((m) => `${m.value} ${m.label}`).join("; ")}.`,
      );
    out.push(
      "",
      `Problem: ${cs.problem}`,
      "",
      "My part:",
      ...cs.myPart.map((x) => `- ${x}`),
      "",
      "Hard parts:",
      ...cs.hardParts.map((h) => `- ${h.title}: ${h.detail}`),
      "",
      "Outcome:",
      ...cs.outcome.map((x) => `- ${x}`),
    );
    if (cs.learnings) out.push("", `Learnings: ${cs.learnings}`);
    out.push("", `Case study: ${url(`/work/${p.slug}`)}`);
  }
  return out;
}

/** Everything in one file: the header, the full résumé and every case study as text. */
export function llmsFullTxt(): string {
  return [
    ...header(),
    resumeMarkdown(resolveRecord()),
    ...caseStudies(),
    "",
  ].join("\n");
}
