import { describe, expect, it } from "vitest";
import { pageMetadata, SITE_TITLE } from "./metadata";

describe("pageMetadata", () => {
  it("sets canonical, OpenGraph and Twitter fields together", () => {
    const m = pageMetadata({ title: "Work", description: "d", path: "/work" });
    expect(m.title).toBe("Work");
    expect(m.description).toBe("d");
    expect(m.alternates?.canonical).toBe("/work");
    expect(m.openGraph).toMatchObject({
      type: "website",
      url: "/work",
      siteName: "Aryansh Mahato",
      title: "Work",
      description: "d",
      locale: "en_US",
    });
    expect(m.twitter).toMatchObject({
      card: "summary_large_image",
      title: "Work",
      description: "d",
    });
  });

  it("passes the page type through", () => {
    const m = pageMetadata({
      title: "T",
      description: "d",
      path: "/x",
      type: "article",
    });
    expect(m.openGraph).toMatchObject({ type: "article" });
  });

  it("keeps the layout's page title but names the site in previews when none is given", () => {
    const m = pageMetadata({ description: "d", path: "/", type: "profile" });
    expect(m.title).toBeUndefined();
    expect(SITE_TITLE).toBe(
      "Aryansh Mahato | Tech Lead · Full-Stack & Cloud Architect",
    );
    expect(m.openGraph).toMatchObject({ title: SITE_TITLE, type: "profile" });
    expect(m.twitter).toMatchObject({ title: SITE_TITLE });
  });

  it("names the site preview image, since a page's openGraph replaces the layout's", () => {
    const m = pageMetadata({ title: "T", description: "d", path: "/x" });
    const image = {
      url: "/opengraph-image",
      width: 1200,
      height: 630,
      alt: "Aryansh Mahato, Tech Lead · Full-Stack & Cloud Architect",
    };
    expect(m.openGraph).toMatchObject({ images: [image] });
    expect(m.twitter).toMatchObject({ images: [image] });
  });

  it("uses a page's own preview image when given", () => {
    const image = { url: "/work/x/opengraph-image", alt: "X, a case study" };
    const m = pageMetadata({
      title: "X",
      description: "d",
      path: "/work/x",
      type: "article",
      image,
    });
    expect(m.openGraph).toMatchObject({
      images: [{ ...image, width: 1200, height: 630 }],
    });
    expect(m.twitter).toMatchObject({
      images: [{ ...image, width: 1200, height: 630 }],
    });
  });
});
