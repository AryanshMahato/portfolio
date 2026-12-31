import {
  achievements,
  certifications,
  experience,
  profile,
  resumes,
  type SkillGroup,
  type SkillLevel,
  skills,
  socials,
  type YearMonth,
} from "@/content";
import { flagships, otherProjects } from "@/lib/projects";
import {
  achievementLine,
  contactLocation,
  defaultVariant,
  formatResumePeriod,
  linkFor,
  type ResumeDocument,
  type ResumeLink,
  skillLabel,
} from "@/lib/resume";

/** Every skill group, in résumé order, then the groups the two-page PDFs leave out. */
export const RECORD_SKILL_GROUPS: SkillGroup[] = [
  "Languages",
  "Backend",
  "Frontend",
  "Data",
  "Cloud & DevOps",
  "AI Tooling",
  "Practices",
  "Testing",
  "Tools",
];

/**
 * The owner's full record: everything the résumés say, uncut. Feeds /resume.md, /resume.json,
 * the llms files and JSON-LD. It only ever adds to the PDFs and never contradicts them.
 * No phone: that stays in the PDF and Word files.
 */
export interface SiteRecord {
  name: string;
  title: string;
  summary: string;
  contact: { email: string; location: string; links: ResumeLink[] };
  skills: {
    group: SkillGroup;
    items: { label: string; level: SkillLevel }[];
  }[];
  experience: {
    role: string;
    company: string;
    start: YearMonth;
    end: YearMonth | null;
    period: string;
    bullets: string[];
  }[];
  certifications: {
    name: string;
    issuer: string;
    year: number;
    url?: string;
  }[];
  projects: {
    slug: string;
    title: string;
    org: string;
    summary: string;
    tech: string[];
    flagship: boolean;
    start?: YearMonth;
    end?: YearMonth | null;
    period?: string;
    url?: string;
  }[];
  achievements: {
    line: string;
    title: string;
    org: string;
    year: number;
    quarter: string;
  }[];
  downloads: ResumeLink[];
}

const LEVELS: SkillLevel[] = ["core", "proficient", "familiar"];

function recordProjects(): SiteRecord["projects"] {
  const flags = flagships().flatMap((p) => {
    if (!p.caseStudy) return [];
    const { start, end } = p.caseStudy.period;
    return [
      {
        slug: p.slug,
        title: p.title,
        org: p.org,
        summary: p.summary,
        tech: p.tech,
        flagship: true,
        start,
        end,
        period: formatResumePeriod(start, end),
        url: `${profile.url}/work/${p.slug}`,
      },
    ];
  });
  const cards = otherProjects().map((p) => ({
    slug: p.slug,
    title: p.title,
    org: p.org,
    summary: p.summary,
    tech: p.tech,
    flagship: false,
  }));
  return [...flags, ...cards];
}

export function resolveRecord(): SiteRecord {
  const v = defaultVariant();
  const social = (id: string) => socials.find((s) => s.id === id)?.url;
  return {
    name: profile.name,
    title: v.title,
    summary: v.summary,
    contact: {
      email: profile.email,
      location: contactLocation(),
      links: [profile.url, social("linkedin"), social("github")]
        .filter((u): u is string => Boolean(u))
        .map(linkFor),
    },
    skills: RECORD_SKILL_GROUPS.flatMap((group) => {
      const items = LEVELS.flatMap((level) =>
        skills
          .filter((s) => s.group === group && s.level === level)
          .map((s) => ({ label: skillLabel(s), level })),
      );
      return items.length > 0 ? [{ group, items }] : [];
    }),
    experience: experience.map((e) => ({
      role: e.role,
      company: e.company,
      start: e.start,
      end: e.end,
      period: formatResumePeriod(e.start, e.end),
      bullets: e.highlights.map((h) => h.text),
    })),
    certifications: certifications.map(({ name, issuer, year, url }) => ({
      name,
      issuer,
      year,
      ...(url ? { url } : {}),
    })),
    projects: recordProjects(),
    achievements: achievements.map((a) => {
      const [year, quarter] = a.period.split(" ");
      return {
        line: achievementLine(a),
        title: a.title,
        org: a.org,
        year: Number(year),
        quarter,
      };
    }),
    downloads: [
      ...resumes.map((r) => ({
        label: `${r.label} résumé (PDF)`,
        url: `${profile.url}/resumes/${r.id}.pdf`,
      })),
      ...resumes.map((r) => ({
        label: `${r.label} résumé (Word)`,
        url: `${profile.url}/resumes/${r.id}.docx`,
      })),
      { label: "All résumés", url: `${profile.url}/resumes` },
    ],
  };
}

/**
 * Facts in a résumé that the record lacks, as "<part>: <text>". A variant rewrite counts as
 * present when its canonical text (looked up in `canonical`) is in the record.
 */
export function recordGaps(
  doc: ResumeDocument,
  record: SiteRecord,
  canonical: Map<string, string>,
): string[] {
  const gaps: string[] = [];
  const check = (part: string, have: string[], want: string[]) => {
    const set = new Set(have);
    for (const w of want) if (!set.has(w)) gaps.push(`${part}: ${w}`);
  };
  check(
    "skills",
    record.skills.flatMap((g) => g.items.map((i) => i.label)),
    [...doc.skills.flatMap((g) => g.items), ...doc.also.items],
  );
  check(
    "experience",
    record.experience.flatMap((e) => e.bullets),
    doc.experience.flatMap((e) => e.bullets.map((b) => canonical.get(b) ?? b)),
  );
  check(
    "certifications",
    record.certifications.map((c) => c.name),
    doc.certifications.map((c) => c.name),
  );
  check(
    "achievements",
    record.achievements.map((a) => a.line),
    doc.achievements,
  );
  check(
    "projects",
    record.projects.map((p) => `${p.title}: ${p.summary}`),
    doc.projects.map((p) => `${p.title}: ${p.line}`),
  );
  return gaps;
}
