import { home, type Project, projects } from "@/content";

export function flagships(): Project[] {
  return home.featured.flatMap((slug) =>
    projects.filter((p) => p.slug === slug && p.tier === "flagship"),
  );
}

export function otherProjects(): Project[] {
  const slugs = new Set(flagships().map((p) => p.slug));
  return projects.filter((p) => !slugs.has(p.slug));
}

export function nextFlagship(slug: string): Project | undefined {
  const list = flagships();
  const i = list.findIndex((p) => p.slug === slug);
  return i < 0 ? undefined : list[(i + 1) % list.length];
}
