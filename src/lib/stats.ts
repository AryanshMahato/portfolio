import type {
  Achievement,
  Certification,
  Experience,
  Project,
  Skill,
  SkillGroup,
} from "@/content";

const WORDS = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
];

export function yearsBuilding(exp: Experience[], now: Date): number {
  const earliest = exp.map((e) => e.start).sort()[0];
  const [y, m] = earliest.split("-").map(Number);
  const months = (now.getFullYear() - y) * 12 + (now.getMonth() + 1 - m);
  return Math.floor(months / 12);
}

export function countAward(achievements: Achievement[], title: string): number {
  return achievements.filter((a) => a.title === title).length;
}

export function numberWord(n: number): string {
  return Number.isInteger(n) && n >= 1 && n <= 10 ? WORDS[n] : String(n);
}

export const STATS_PROJECT = "telecom-ingestion-engine";
const AWARD = "Developer of the Quarter";

export function homeStats(
  c: {
    experience: Experience[];
    achievements: Achievement[];
    certifications: Certification[];
    projects: Project[];
  },
  now: Date,
): { value: string; label: string }[] {
  const metrics = c.projects.find((p) => p.slug === STATS_PROJECT)?.metrics;
  if (!metrics || metrics.length < 2)
    throw new Error(`${STATS_PROJECT} needs two metrics for the home strip`);
  const [main, second] = metrics;
  return [
    {
      value: main.value,
      label: `${main.label}, ${second.value} ${second.label}`,
    },
    {
      value: `${yearsBuilding(c.experience, now)}+ yrs`,
      label: "building end to end",
    },
    { value: `${countAward(c.achievements, AWARD)}×`, label: AWARD },
    {
      value: c.certifications.map((x) => x.short).join(" · "),
      label: "certified architect",
    },
  ];
}

export type DriverTab =
  | "all"
  | "frontend"
  | "backend"
  | "cloud"
  | "data"
  | "ai";

const TAB_GROUPS: Record<Exclude<DriverTab, "all">, SkillGroup> = {
  frontend: "Frontend",
  backend: "Backend",
  cloud: "Cloud & DevOps",
  data: "Data",
  ai: "AI Tooling",
};

export function driverTabs(
  skills: Skill[],
  dailyDrivers: string[],
): Record<DriverTab, string[]> {
  const inGroup = (g: SkillGroup) =>
    skills.filter((s) => s.group === g).map((s) => s.name);
  const core = skills.filter((s) => s.level === "core").map((s) => s.name);
  return {
    all: [...core, ...dailyDrivers.filter((n) => !core.includes(n))],
    frontend: inGroup(TAB_GROUPS.frontend),
    backend: inGroup(TAB_GROUPS.backend),
    cloud: inGroup(TAB_GROUPS.cloud),
    data: inGroup(TAB_GROUPS.data),
    ai: inGroup(TAB_GROUPS.ai),
  };
}
