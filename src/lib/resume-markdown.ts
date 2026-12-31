import type { SiteRecord } from "@/lib/record";

/** Escape what Markdown would read as formatting, so content renders literally. */
export function escapeMarkdown(s: string): string {
  return s.replace(/[\\*_`[\]]/g, "\\$&").replace(/^(#)/gm, "\\$1");
}

const link = (label: string, url: string) =>
  `[${escapeMarkdown(label)}](${url})`;

/** "a, b; familiar: c, d": the level split agents can use, on one line. */
function skillLine(items: SiteRecord["skills"][number]["items"]): string {
  const known = items.filter((i) => i.level !== "familiar");
  const familiar = items.filter((i) => i.level === "familiar");
  const parts = [known.map((i) => i.label).join(", ")].filter(Boolean);
  if (familiar.length)
    parts.push(`familiar: ${familiar.map((i) => i.label).join(", ")}`);
  return escapeMarkdown(parts.join("; "));
}

/** The full record as Markdown that reads well raw: served at /resume.md. */
export function resumeMarkdown(r: SiteRecord): string {
  const out: string[] = [
    `# ${escapeMarkdown(r.name)}`,
    "",
    escapeMarkdown(r.title),
    "",
    [
      r.contact.email,
      escapeMarkdown(r.contact.location),
      ...r.contact.links.map((l) => link(l.label, l.url)),
    ].join(" · "),
    "",
    "## Summary",
    "",
    escapeMarkdown(r.summary),
    "",
    "## Skills",
    "",
    ...r.skills.map(
      (g) => `- **${escapeMarkdown(g.group)}:** ${skillLine(g.items)}`,
    ),
    "",
    "## Experience",
  ];
  for (const e of r.experience)
    out.push(
      "",
      `### ${escapeMarkdown(e.role)}, ${escapeMarkdown(e.company)}`,
      "",
      e.period,
      "",
      ...e.bullets.map((b) => `- ${escapeMarkdown(b)}`),
    );
  out.push(
    "",
    "## Certifications",
    "",
    ...r.certifications.map((c) => {
      const text = escapeMarkdown(`${c.name}, ${c.issuer}, ${c.year}`);
      return c.url ? `- ${text} (${link("credential", c.url)})` : `- ${text}`;
    }),
    "",
    "## Projects",
    "",
    ...r.projects.map((p) => {
      const where = p.period ? `${p.org}, ${p.period}` : p.org;
      const tech = p.tech.length ? ` Tech: ${p.tech.join(", ")}.` : "";
      const text = `- **${escapeMarkdown(p.title)}** (${escapeMarkdown(where)}): ${escapeMarkdown(p.summary)}${escapeMarkdown(tech)}`;
      return p.url ? `${text} ${link("Case study", p.url)}` : text;
    }),
    "",
    "## Achievements",
    "",
    ...r.achievements.map((a) => `- ${escapeMarkdown(a.line)}`),
    "",
    "## Downloads",
    "",
    ...r.downloads.map((d) => `- ${link(d.label, d.url)}`),
    "",
  );
  return out.join("\n");
}
