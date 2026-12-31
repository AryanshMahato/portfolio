import { describe, expect, it } from "vitest";
import { certifications, profile, skills, socials } from "@/content";
import { findDiscretionLeaks } from "@/lib/discretion";
import { flagships } from "@/lib/projects";
import { defaultVariant } from "@/lib/resume";
import { findEmDashes } from "@/lib/typography";
import { TEST_RESUME_PHONE } from "../../tests/test-phone";
import {
  breadcrumbs,
  caseStudyArticle,
  jsonLdHtml,
  PERSON_ID,
  profilePage,
  siteGraph,
  WEBSITE_ID,
} from "./structured-data";

type Node = Record<string, unknown>;
const graph = () => siteGraph()["@graph"] as Node[];
const person = () => graph().find((n) => n["@type"] === "Person") as Node;
const website = () => graph().find((n) => n["@type"] === "WebSite") as Node;

function keysDeep(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(keysDeep);
  if (value && typeof value === "object")
    return Object.entries(value).flatMap(([k, v]) => [k, ...keysDeep(v)]);
  return [];
}

const all = () => [
  siteGraph(),
  profilePage(),
  breadcrumbs([{ name: "Work", path: "/work" }]),
  ...flagships().map(caseStudyArticle),
];

describe("siteGraph", () => {
  it("uses the stable ids", () => {
    expect(siteGraph()["@context"]).toBe("https://schema.org");
    expect(person()["@id"]).toBe("https://aryansh.dev/#person");
    expect(PERSON_ID).toBe("https://aryansh.dev/#person");
    expect(website()["@id"]).toBe(WEBSITE_ID);
    expect(WEBSITE_ID).toBe("https://aryansh.dev/#website");
  });

  it("describes the person from content", () => {
    const p = person();
    expect(p.name).toBe(profile.name);
    expect(p.url).toBe(profile.url);
    expect(p.jobTitle).toBe(defaultVariant().title);
    expect(p.sameAs).toEqual(
      socials.filter((s) => s.id !== "email").map((s) => s.url),
    );
    expect(p.knowsAbout).toEqual(
      skills.filter((s) => s.level === "core").map((s) => s.name),
    );
    expect((p.worksFor as Node).name).toBe("SourceFuse Technologies");
  });

  it("lists every certification as a credential", () => {
    const creds = person().hasCredential as Node[];
    expect(creds).toHaveLength(certifications.length);
    certifications.forEach((c, i) => {
      expect(creds[i]["@type"]).toBe("EducationalOccupationalCredential");
      expect(creds[i].credentialCategory).toBe("certification");
      expect(creds[i].name).toBe(c.name);
      expect((creds[i].recognizedBy as Node).name).toBe(c.issuer);
      expect(creds[i].url).toBe(c.url);
    });
  });

  it("never carries a phone, an address or a seeks field", () => {
    for (const data of all())
      for (const k of ["telephone", "seeks", "address"])
        expect(keysDeep(data)).not.toContain(k);
  });

  it("names the person as the site's publisher", () => {
    expect(website().publisher).toEqual({ "@id": PERSON_ID });
  });
});

describe("page graphs", () => {
  it("the home page is the person's profile page, named in its own block", () => {
    expect(profilePage()).toMatchObject({
      "@type": "ProfilePage",
      mainEntity: {
        "@type": "Person",
        "@id": PERSON_ID,
        name: profile.name,
        url: profile.url,
      },
    });
  });

  it("breadcrumbs start at home with absolute urls", () => {
    expect(
      breadcrumbs([{ name: "Work", path: "/work" }]).itemListElement,
    ).toEqual([
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: "https://aryansh.dev/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Work",
        item: "https://aryansh.dev/work",
      },
    ]);
  });

  it("each case study is an article by the person, with no invented date", () => {
    for (const p of flagships()) {
      const a = caseStudyArticle(p);
      expect(a["@type"]).toBe("Article");
      expect(a.headline).toBe(p.title);
      // Named in this block too: not every reader joins nodes across script tags.
      expect(a.author).toEqual({
        "@type": "Person",
        "@id": PERSON_ID,
        name: profile.name,
        url: profile.url,
      });
      expect(a.url).toBe(`https://aryansh.dev/work/${p.slug}`);
      expect(a).not.toHaveProperty("datePublished");
    }
  });
});

describe("jsonLdHtml", () => {
  it("cannot close the script tag", () => {
    const html = jsonLdHtml({ a: "</script><b>" });
    expect(html).not.toContain("<");
    expect(JSON.parse(html)).toEqual({ a: "</script><b>" });
  });

  it("never carries the phone, an em dash or availability wording", () => {
    for (const data of all()) {
      const html = jsonLdHtml(data);
      expect(html).not.toContain(TEST_RESUME_PHONE);
      expect(html.replace(/\D/g, "")).not.toContain(
        TEST_RESUME_PHONE.replace(/\D/g, ""),
      );
      expect(findEmDashes(html)).toBe(0);
      expect(findDiscretionLeaks(html)).toEqual([]);
    }
  });
});
