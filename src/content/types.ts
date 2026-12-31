export type YearMonth = `${number}-${string}`;

export interface Profile {
  name: string;
  title: string;
  headline: string;
  subheadline: string;
  metaDescription: string;
  summary: string;
  about: string[];
  email: string;
  url: "https://aryansh.dev";
  timezone: "Asia/Kolkata";
  timezoneLabel: "IST (UTC+5:30)";
  /** Short zone name shown after live times, e.g. "IST". */
  timezoneShort: string;
  /** Handle shown on the profile card, e.g. "aryansh.mahato". */
  handle: string;
  /** Cloud region shown on the profile card (where the owner is based). */
  region: string;
  workRegions: string[];
  /** Country shown in the résumé contact line, e.g. "India". */
  location: string;
  /** ISO 3166-1 alpha-2 country code, for /resume.json. */
  countryCode: string;
}

export interface Social {
  id: "github" | "linkedin" | "hashnode" | "credly" | "email";
  label: string;
  url: string;
}

export type Tag =
  | "leadership"
  | "frontend"
  | "backend"
  | "cloud"
  | "data"
  | "ai"
  | "go"
  | "js"
  | "java"
  | "dotnet"
  | "react"
  | "angular";

export type ResumeVariantId = "polyglot" | "go" | "backend-js";

export interface ResumesPageCopy {
  eyebrow: string;
  title: string;
  intro: string;
  metaTitle: string;
  metaDescription: string;
  /** Label on the default variant's card. */
  defaultBadge: string;
}

export interface ResumeVariant {
  /** URL segment: /resumes/<id>, /resumes/<id>.pdf, /resumes/<id>.docx. */
  id: ResumeVariantId;
  /** Short name for page copy and the PDF title, e.g. "Go". */
  label: string;
  /** The résumé's title line. */
  title: string;
  summary: string;
  /** Priority order. Empty keeps every highlight in content order (Polyglot). */
  focusTags: Tag[];
  /** Flagship project slugs, in order; slugs not listed are left out. */
  projectOrder: string[];
  /** PDF download name; the Word file uses the same name with .docx. */
  fileName: string;
  default?: true;
}

export interface Highlight {
  text: string;
  tags: Tag[];
  rewrite?: Partial<Record<ResumeVariantId, string>>;
}

export interface Experience {
  company: string;
  role: string;
  start: YearMonth;
  end: YearMonth | null;
  highlights: Highlight[];
  tech: string[];
}

export type ProjectTier = "flagship" | "card";

export interface Metric {
  value: string;
  label: string;
}

export interface CaseStudy {
  period: { start: YearMonth; end: YearMonth | null };
  role: string;
  teamSize?: string;
  metrics: Metric[];
  problem: string;
  myPart: string[];
  hardParts: { title: string; detail: string }[];
  outcome: string[];
  learnings?: string;
  /** Diagram file name in src/content/diagrams/ (without .diagram). */
  diagram: string;
  series?: string;
}

export interface Project {
  slug: string;
  title: string;
  org: string;
  summary: string;
  tech: string[];
  tier: ProjectTier;
  caseStudy?: CaseStudy;
  /** Headline numbers shown on the home page. */
  metrics?: Metric[];
  /** Three short points shown next to the project on the home page. */
  points?: string[];
  focus?: Tag[];
  /** Simplified, generic diagram used until a complete caseStudy exists. */
  /** Simplified home-page diagram file name in src/content/diagrams/. */
  preview?: string;
}

export type ServiceIcon = "code" | "lead" | "cloud" | "review" | "scale" | "ai";

export interface Service {
  title: string;
  description: string;
  icon: ServiceIcon;
  /** Site-relative destination. Set only when a page shows this service; without it the card is static. */
  href?: string;
}

export type SkillGroup =
  | "Languages"
  | "Frontend"
  | "Backend"
  | "Data"
  | "Cloud & DevOps"
  | "Practices"
  | "Testing"
  | "AI Tooling"
  | "Tools";

export type SkillLevel = "core" | "proficient" | "familiar";

export interface Skill {
  name: string;
  group: SkillGroup;
  level: SkillLevel;
  tags: Tag[];
  /** Official documentation URL (https). Daily drivers chips with one link to it. */
  docs?: string;
  /** Other names ATS keyword filters look for, shown once on résumés: "Go (Golang)". */
  aliases?: string[];
}

export interface Certification {
  name: string;
  issuer: string;
  year: number;
  url?: string;
  /** Short brand used in tight spaces, e.g. "AWS". */
  short: string;
  /** Two or three letters for the badge tile, e.g. "AWS", "AI". */
  badge: string;
}

export interface Achievement {
  title: string;
  org: string;
  period: string;
}

export interface UsesItem {
  name: string;
  /** The tool's own one-liner (its GitHub description, or the official site's tagline). */
  description?: string;
  /** Monogram shown when the tool has no usable single-colour logo. */
  mono?: string;
  /** Short, factual note shown under the name. */
  note?: string;
  /** Official site. Without it the row is static (not a link). */
  url?: string;
}

export interface UsesCategory {
  /** Section anchor on /uses (the home page links to `#ai`). */
  id: string;
  title: string;
  items: UsesItem[];
}

export interface BlogCopy {
  eyebrow: string;
  /** The tab title; the layout adds the name. */
  metaTitle: string;
  title: string;
  intro: string;
  /** Lead-in before the link to the old posts. */
  oldPosts: string;
  metaDescription: string;
}

export interface UsesCopy {
  eyebrow: string;
  title: string;
  intro: string;
  metaDescription: string;
}

export interface ProcessStep {
  kicker: string;
  title: string;
  description: string;
  checklist: [string, string, string];
  outcome: string;
}

export type RegionKey = "US" | "EU" | "AUS" | "JP";

/** The home timezone tile: the owner's hours against each region's working day. */
export interface Timezone {
  title: string;
  /** The owner's zone; `at` is [longitude, latitude] on the map. */
  home: { label: string; tz: string; at: [number, number] };
  /** The owner's online hours in `home.tz`, "HH:MM"; wraps midnight when end <= start. */
  hours: { start: string; end: string };
  /** The visitor's working day, local "HH:MM". */
  workday: { start: string; end: string };
  /**
   * Tabs, in order (the first is the default). `tz` and `city` are the reference zone; `match`
   * lists the browser zones that count as this region ("Europe/" is a prefix, others exact).
   */
  regions: {
    key: RegionKey;
    city: string;
    tz: string;
    at: [number, number];
    match: string[];
  }[];
  /** `{city}` and `{range}`/`{label}` are filled in. */
  copy: {
    /** Accessible name of the region tabs. */
    tabs: string;
    lead: string;
    yourTime: string;
    cityTime: string;
    ofYourDay: string;
    allOfIt: string;
    forMe: string;
    none: string;
  };
}

/** A home page section heading: the numbered eyebrow, the title and an optional aside line. */
export interface SectionCopy {
  eyebrow: string;
  title: string;
  aside?: string;
}

export interface Home {
  heroEyebrow: string;
  /** Eyebrow on the site's link-preview image (src/app/opengraph-image.tsx). */
  ogEyebrow: string;
  sections: Record<"work" | "process" | "services", SectionCopy>;
  experienceEyebrow: string;
  nodePhrase: string;
  nodeTag: string;
  featured: string[];
  dailyDrivers: string[];
  howIWork: { title: string; flow: string[]; active: string; note: string };
  whatIBring: { title: string; chips: string[] };
  timezone: Timezone;
  contact: { lead: string; title: string };
  closing: {
    eyebrow: string;
    before: string;
    node: string;
    after: string;
    body: string;
  };
}

export interface WorkCopy {
  eyebrow: string;
  title: string;
  intro: string;
  metaDescription: string;
  /** Section heading above the flagship case-study cards. */
  flagshipsTitle: string;
  /** Section heading above the other project cards. */
  othersTitle: string;
}

export interface ContactOption {
  value: string;
  label: string;
}

/** The contact page: copy and the triage form's options (src/app/contact). */
export interface ContactCopy {
  eyebrow: string;
  intro: string;
  metaTitle: string;
  metaDescription: string;
  /** The email card: the free-form way to get in touch, with its own context. */
  card: {
    tag: string;
    title: string;
    body: string;
    copy: string;
    copied: string;
    copyFailed: string;
  };
  /** The form panel's header. */
  formTitle: string;
  formTag: string;
  /** The phone bottom bar shown once the email card has scrolled away. */
  nudge: { lead: string; button: string };
  /** Service titles the form offers, in `services` order. Never "Technical Leadership". */
  services: string[];
  stages: ContactOption[];
  timelines: ContactOption[];
  engagements: ContactOption[];
  legends: {
    service: string;
    stage: string;
    timeline: string;
    engagement: string;
  };
  labels: {
    name: string;
    email: string;
    link: string;
    linkHint: string;
    timezone: string;
  };
  privacy: string;
  send: string;
  sending: string;
  success: { title: string; body: string };
  errors: {
    required: string;
    name: string;
    email: string;
    link: string;
    timezone: string;
    tooFast: string;
    error: string;
    limit: string;
  };
}
