import type { MetadataRoute } from "next";
import { profile, resumes } from "@/content";
import { MACHINE_FILES } from "@/lib/machine-files";
import { flagships } from "@/lib/projects";

/**
 * Every page route. The sitemap and the route-wide e2e specs (tests/e2e/routes.ts) both read it,
 * so a new page goes here.
 */
export function pageRoutes(): string[] {
  return [
    "/",
    "/work",
    ...flagships().map((p) => `/work/${p.slug}`),
    "/uses",
    "/blog",
    "/contact",
    "/resumes",
    ...resumes.map((v) => `/resumes/${v.id}`),
  ];
}

/** The machine-readable files (src/lib/machine-files.ts). */
export const machineRoutes: string[] = MACHINE_FILES.map((f) => f.path);

/** robots.txt: every crawler, search and AI alike, except on preview deployments. */
export function robotsFor(vercelEnv: string | undefined): MetadataRoute.Robots {
  return {
    rules: [
      vercelEnv === "preview"
        ? { userAgent: "*", disallow: "/" }
        : { userAgent: "*", allow: "/" },
    ],
    sitemap: `${profile.url}/sitemap.xml`,
  };
}
