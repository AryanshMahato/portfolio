import { profile, socials } from "@/content";
import type { SiteRecord } from "@/lib/record";

/** The JSON Resume v1.0.0 fields this site fills (https://jsonresume.org/schema). */
export interface JsonResume {
  $schema: string;
  basics: {
    name: string;
    label: string;
    email: string;
    url: string;
    summary: string;
    location: { countryCode: string };
    profiles: { network: string; username: string; url: string }[];
  };
  work: {
    name: string;
    position: string;
    startDate: string;
    endDate?: string;
    highlights: string[];
  }[];
  skills: { name: string; keywords: string[] }[];
  certificates: { name: string; issuer: string; date: string; url?: string }[];
  awards: { title: string; awarder: string; date: string; summary: string }[];
  projects: {
    name: string;
    description: string;
    entity: string;
    keywords: string[];
    startDate?: string;
    endDate?: string;
    url?: string;
  }[];
  meta: { canonical: string; version: string };
}

const NETWORKS = { linkedin: "LinkedIn", github: "GitHub", credly: "Credly" };

/** The full record in JSON Resume form: served at /resume.json. */
export function jsonResume(r: SiteRecord): JsonResume {
  return {
    $schema:
      "https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json",
    basics: {
      name: r.name,
      label: r.title,
      email: r.contact.email,
      url: profile.url,
      summary: r.summary,
      location: { countryCode: profile.countryCode },
      profiles: Object.entries(NETWORKS).flatMap(([id, network]) => {
        const url = socials.find((s) => s.id === id)?.url;
        if (!url) return [];
        const username = new URL(url).pathname.split("/").filter(Boolean).pop();
        return username ? [{ network, username, url }] : [];
      }),
    },
    work: r.experience.map((e) => ({
      name: e.company,
      position: e.role,
      startDate: e.start,
      ...(e.end ? { endDate: e.end } : {}),
      highlights: e.bullets,
    })),
    skills: r.skills.map((g) => ({
      name: g.group,
      keywords: g.items.map((i) => i.label),
    })),
    certificates: r.certifications.map((c) => ({
      name: c.name,
      issuer: c.issuer,
      date: String(c.year),
      ...(c.url ? { url: c.url } : {}),
    })),
    awards: r.achievements.map((a) => ({
      title: a.title,
      awarder: a.org,
      date: String(a.year),
      summary: `${a.quarter} ${a.year}`,
    })),
    projects: r.projects.map((p) => ({
      name: p.title,
      description: p.summary,
      entity: p.org,
      keywords: p.tech,
      ...(p.flagship && p.start ? { startDate: p.start } : {}),
      ...(p.flagship && p.end ? { endDate: p.end } : {}),
      ...(p.url ? { url: p.url } : {}),
    })),
    meta: { canonical: `${profile.url}/resume.json`, version: "v1.0.0" },
  };
}
