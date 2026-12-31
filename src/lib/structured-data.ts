import {
  certifications,
  type Project,
  profile,
  skills,
  socials,
} from "@/content";
import { resolveRecord } from "@/lib/record";

/** Stable ids: other pages and other sites point at these. Never change them. */
export const PERSON_ID = `${profile.url}/#person`;
export const WEBSITE_ID = `${profile.url}/#website`;

const CONTEXT = "https://schema.org";

/**
 * The person as referenced from page blocks: the @id plus name and url, because not every reader
 * joins nodes across separate script tags.
 */
const personRef = () => ({
  "@type": "Person",
  "@id": PERSON_ID,
  name: profile.name,
  url: profile.url,
});
const abs = (path: string) =>
  path === "/" ? `${profile.url}/` : `${profile.url}${path}`;

/** Site-wide graph in the root layout: the site and the person behind it. No phone, no address. */
export function siteGraph(): Record<string, unknown> {
  const record = resolveRecord();
  const current = record.experience.find((e) => e.end === null);
  return {
    "@context": CONTEXT,
    "@graph": [
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        url: abs("/"),
        name: profile.name,
        publisher: { "@id": PERSON_ID },
      },
      {
        "@type": "Person",
        "@id": PERSON_ID,
        name: profile.name,
        url: profile.url,
        email: profile.email,
        jobTitle: record.title,
        description: profile.metaDescription,
        ...(current
          ? { worksFor: { "@type": "Organization", name: current.company } }
          : {}),
        knowsAbout: skills.filter((s) => s.level === "core").map((s) => s.name),
        hasCredential: certifications.map((c) => ({
          "@type": "EducationalOccupationalCredential",
          name: c.name,
          credentialCategory: "certification",
          recognizedBy: { "@type": "Organization", name: c.issuer },
          ...(c.url ? { url: c.url } : {}),
        })),
        sameAs: socials.filter((s) => s.id !== "email").map((s) => s.url),
      },
    ],
  };
}

/** The home page: the person's profile page. */
export function profilePage(): Record<string, unknown> {
  return {
    "@context": CONTEXT,
    "@type": "ProfilePage",
    url: abs("/"),
    mainEntity: personRef(),
  };
}

/** Home, then each crumb in order. */
export function breadcrumbs(items: { name: string; path: string }[]): {
  "@context": string;
  "@type": "BreadcrumbList";
  itemListElement: Record<string, unknown>[];
} {
  return {
    "@context": CONTEXT,
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Home", path: "/" }, ...items].map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: abs(c.path),
    })),
  };
}

/** A case study as an article by the person. No datePublished: content has no true date. */
export function caseStudyArticle(p: Project): Record<string, unknown> {
  const url = abs(`/work/${p.slug}`);
  return {
    "@context": CONTEXT,
    "@type": "Article",
    headline: p.title,
    description: p.summary,
    url,
    mainEntityOfPage: url,
    image: `${url}/opengraph-image`,
    author: personRef(),
    publisher: { "@id": PERSON_ID },
  };
}

/** JSON for a script tag: `<` is escaped so no string can close the tag. */
export function jsonLdHtml(data: object): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
