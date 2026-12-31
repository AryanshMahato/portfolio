import { home, projects, resumes, socials } from "@/content";
import { type EventName, type EventProps, networkFor } from "@/lib/analytics";

export const NAV_LINKS: { label: string; href: string }[] = [
  { label: "home", href: "/" },
  { label: "work", href: "/work" },
  { label: "blog", href: "/blog" },
  { label: "uses", href: "/uses" },
  { label: "résumés", href: "/resumes" },
  { label: "contact", href: "/contact" },
];

export type CommandGroup = "Go to" | "Projects" | "Actions" | "Elsewhere";

export type CommandItem = {
  id: string;
  group: CommandGroup;
  label: string;
  href?: string;
  action?: "copy-email" | "toggle-theme";
  /** The analytics event the item sends when run (copy and theme count themselves). */
  track?: { name: EventName; props?: EventProps };
};

const PAGE_LABELS: Record<string, string> = {
  "/": "Home",
  "/work": "Work",
  "/blog": "Blog",
  "/uses": "Uses",
  "/resumes": "Résumés",
  "/contact": "Contact",
};

const SECTIONS: [string, string][] = [
  ["/#work", "Selected work"],
  ["/#process", "How I work"],
  ["/#services", "What I offer"],
  ["/#experience", "Experience"],
];

const ELSEWHERE = ["github", "linkedin", "hashnode", "credly"] as const;

export function buildCommandItems(): CommandItem[] {
  const goTo: CommandItem[] = [
    ...NAV_LINKS.map((l) => ({
      id: `page:${l.href}`,
      group: "Go to" as const,
      label: PAGE_LABELS[l.href],
      href: l.href,
    })),
    ...SECTIONS.map(([href, label]) => ({
      id: `section:${href}`,
      group: "Go to" as const,
      label,
      href,
    })),
  ];
  const featured: CommandItem[] = home.featured.flatMap((slug) => {
    const p = projects.find((x) => x.slug === slug);
    return p
      ? [
          {
            id: `project:${slug}`,
            group: "Projects" as const,
            label: p.title,
            href: p.tier === "flagship" ? `/work/${slug}` : "/#work",
          },
        ]
      : [];
  });
  const actions: CommandItem[] = [
    {
      id: "action:copy-email",
      group: "Actions",
      label: "Copy email address",
      action: "copy-email",
    },
    {
      id: "action:toggle-theme",
      group: "Actions",
      label: "Toggle theme",
      action: "toggle-theme",
    },
    {
      id: "action:resume",
      group: "Actions",
      label: "Download résumé",
      href: "/resume",
      track: {
        name: "resume-download",
        props: {
          variant: resumes.find((v) => v.default)?.id ?? "",
          format: "pdf",
        },
      },
    },
  ];
  const elsewhere: CommandItem[] = socials
    .filter((s) => (ELSEWHERE as readonly string[]).includes(s.id))
    .map((s) => ({
      id: `social:${s.id}`,
      group: "Elsewhere" as const,
      label: s.label,
      href: s.url,
      track: {
        name: "social-click" as const,
        props: { network: networkFor(s.url) },
      },
    }));
  return [...goTo, ...featured, ...actions, ...elsewhere];
}
