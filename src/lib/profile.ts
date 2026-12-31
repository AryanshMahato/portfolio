import type { Profile } from "@/content";

/** "Aryansh Mahato" → "AM". */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase())
    .join("");
}

/** "https://aryansh.dev" → "aryansh.dev". */
export function siteHost(p: Pick<Profile, "url">): string {
  return new URL(p.url).host;
}
