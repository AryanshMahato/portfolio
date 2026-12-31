import {
  type Achievement,
  achievements,
  certifications,
  experience,
  profile,
  projects,
  type ResumeVariant,
  type ResumeVariantId,
  resumes,
  type Skill,
  type SkillGroup,
  skills,
  socials,
  type Tag,
  type YearMonth,
} from "@/content";
import { formatYearMonth } from "@/lib/period";
import { resumePhone } from "./resume-phone";

/** A link shown as its full visible text (ATS cannot follow "LinkedIn"-style labels). */
export interface ResumeLink {
  label: string;
  url: string;
}

/** One résumé, fully resolved. Every renderer (HTML, PDF, Word) draws this and nothing else. */
export interface ResumeDocument {
  variant: ResumeVariantId;
  name: string;
  title: string;
  contact: {
    email: string;
    phone?: string;
    location: string;
    links: ResumeLink[];
  };
  summary: string;
  skills: { group: string; items: string[] }[];
  also: { label: string; items: string[] };
  experience: {
    role: string;
    company: string;
    period: string;
    bullets: string[];
  }[];
  certifications: { name: string; issuer: string; year: number }[];
  projects: {
    title: string;
    org: string;
    period: string;
    line: string;
    tech: string[];
    link: ResumeLink;
  }[];
  achievements: string[];
}

/** Section headings, exact and in order. */
export const RESUME_HEADINGS = [
  "SUMMARY",
  "SKILLS",
  "EXPERIENCE",
  "CERTIFICATIONS",
  "PROJECTS",
  "ACHIEVEMENTS",
] as const;

const SKILL_GROUPS: SkillGroup[] = [
  "Languages",
  "Backend",
  "Frontend",
  "Data",
  "Cloud & DevOps",
  "AI Tooling",
  "Practices",
];
const MAX_PER_GROUP = 12;
const MAX_ALSO = 10;
/**
 * Tags every variant keeps, with their rank when an item matches no focus tag: AI work right after
 * the first focus tag, leadership after the second. An item with a focus tag ranks by that tag.
 */
const ALWAYS: Partial<Record<Tag, number>> = { ai: 0.5, leadership: 1.5 };

export function resumeVariant(id: string): ResumeVariant | undefined {
  return resumes.find((v) => v.id === id);
}

export function defaultVariant(): ResumeVariant {
  const v = resumes.find((r) => r.default);
  if (!v) throw new Error("no default résumé variant");
  return v;
}

/** "Dec 2022 - Present": a spaced hyphen, the separator parsers handle most reliably. */
export function formatResumePeriod(
  start: YearMonth,
  end: YearMonth | null,
): string {
  return `${formatYearMonth(start)} - ${end ? formatYearMonth(end) : "Present"}`;
}

/** "Go (Golang)": the name plus the other names keyword filters look for. */
export function skillLabel(s: Skill): string {
  return s.aliases?.length ? `${s.name} (${s.aliases.join(", ")})` : s.name;
}

/** Rank of an item's best tag for a variant; lower is earlier, Infinity means not relevant. */
function rank(tags: Tag[], focus: Tag[]): number {
  const hits = tags.map((t) => focus.indexOf(t)).filter((i) => i >= 0);
  if (hits.length > 0) return Math.min(...hits);
  const always = tags.flatMap((t) => ALWAYS[t] ?? []);
  return always.length > 0 ? Math.min(...always) : Number.POSITIVE_INFINITY;
}

function byRank<T>(items: T[], key: (item: T) => number): T[] {
  return items
    .map((item, i) => ({ item, i, k: key(item) }))
    .sort((a, b) => a.k - b.k || a.i - b.i)
    .map((x) => x.item);
}

const levelOrder = (s: Skill) => (s.level === "core" ? 0 : 1);

function resolveSkills(v: ResumeVariant): {
  rows: ResumeDocument["skills"];
  also: ResumeDocument["also"];
} {
  const focused = v.focusTags.length > 0;
  const listed = new Set<string>();
  const rows: ResumeDocument["skills"] = [];
  for (const group of SKILL_GROUPS) {
    let pool = skills.filter(
      (s) => s.group === group && s.level !== "familiar",
    );
    if (focused)
      pool = byRank(
        pool.filter(
          (s) => rank(s.tags, v.focusTags) < Number.POSITIVE_INFINITY,
        ),
        (s) => rank(s.tags, v.focusTags) * 10 + levelOrder(s),
      );
    else pool = byRank(pool, levelOrder);
    const picked = pool.slice(0, MAX_PER_GROUP);
    if (picked.length === 0) continue;
    for (const s of picked) listed.add(s.name);
    rows.push({ group, items: picked.map(skillLabel) });
  }
  if (!focused)
    return {
      rows,
      also: {
        label: "Also familiar with",
        items: skills.filter((s) => s.level === "familiar").map(skillLabel),
      },
    };
  const rest = skills.filter(
    (s) =>
      (s.group === "Languages" || s.group === "Frontend") &&
      s.level !== "familiar" &&
      !listed.has(s.name),
  );
  return {
    rows,
    also: {
      label: "Also",
      items: byRank(rest, levelOrder).slice(0, MAX_ALSO).map(skillLabel),
    },
  };
}

function resolveExperience(v: ResumeVariant): ResumeDocument["experience"] {
  return experience.map((e) => {
    const text = (h: (typeof e.highlights)[number]) =>
      h.rewrite?.[v.id] ?? h.text;
    let kept = e.highlights;
    if (v.focusTags.length > 0) {
      kept = byRank(
        e.highlights.filter(
          (h) => rank(h.tags, v.focusTags) < Number.POSITIVE_INFINITY,
        ),
        (h) => rank(h.tags, v.focusTags),
      );
      if (kept.length === 0) kept = e.highlights.slice(0, 1);
    }
    return {
      role: e.role,
      company: e.company,
      period: formatResumePeriod(e.start, e.end),
      bullets: kept.map(text),
    };
  });
}

/** A link labelled with its own host and path: "linkedin.com/in/...". */
export function linkFor(url: string): ResumeLink {
  const u = new URL(url);
  const host = u.host.replace(/^(www|in)\./, "");
  const path = u.pathname.replace(/\/$/, "");
  return { label: `${host}${path}`, url };
}

/** "India (IST, UTC+5:30)". */
export function contactLocation(): string {
  const m = profile.timezoneLabel.match(/^(\S+) \((.+)\)$/);
  return m
    ? `${profile.location} (${m[1]}, ${m[2]})`
    : `${profile.location} (${profile.timezoneLabel})`;
}

export function resolveResume(
  id: ResumeVariantId,
  opts: { includePhone: boolean },
): ResumeDocument {
  const v = resumeVariant(id);
  if (!v) throw new Error(`unknown résumé variant: ${id}`);
  const social = (sid: string) => socials.find((s) => s.id === sid)?.url;
  const links = [profile.url, social("linkedin"), social("github")]
    .filter((u): u is string => Boolean(u))
    .map(linkFor);
  const { rows, also } = resolveSkills(v);
  const phone = resumePhone();
  return {
    variant: v.id,
    name: profile.name,
    title: v.title,
    contact: {
      email: profile.email,
      ...(opts.includePhone && phone ? { phone } : {}),
      location: contactLocation(),
      links,
    },
    summary: v.summary,
    skills: rows,
    also,
    experience: resolveExperience(v),
    certifications: certifications.map(({ name, issuer, year }) => ({
      name,
      issuer,
      year,
    })),
    projects: v.projectOrder.flatMap((slug) => {
      const p = projects.find((x) => x.slug === slug && x.tier === "flagship");
      if (!p?.caseStudy) return [];
      const { start, end } = p.caseStudy.period;
      return [
        {
          title: p.title,
          org: p.org,
          period: formatResumePeriod(start, end),
          line: p.summary,
          tech: p.tech,
          link: linkFor(`${profile.url}/work/${p.slug}`),
        },
      ];
    }),
    achievements: achievements.map(achievementLine),
  };
}

/** "Developer of the Quarter, Q4 2025, SourceFuse Technologies". */
export function achievementLine(a: Achievement): string {
  const [year, quarter] = a.period.split(" ");
  return `${a.title}, ${quarter} ${year}, ${a.org}`;
}

/** The first sentence of a variant's summary, for cards and meta descriptions. */
export function resumeLead(v: ResumeVariant): string {
  return v.summary.split(/(?<=\.)\s/)[0];
}
