import type { Metadata } from "next";
import { profile } from "@/content";

/** The home page's title, and the preview title for pages without one. */
export const SITE_TITLE = `${profile.name} | ${profile.title}`;

/**
 * The site preview image (src/app/opengraph-image.tsx). A page that sets `openGraph` loses the
 * layout's image, and an explicit image beats a segment's own opengraph-image file, so every
 * page names its image here: this one, or its own (case studies).
 */
const SITE_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: `${profile.name}, ${profile.title}`,
};

/**
 * Every page's metadata. Next replaces a layout's `openGraph` and `twitter` objects wholesale
 * when a page sets its own, so all pages build them here, together.
 */
export function pageMetadata(o: {
  title?: string;
  description: string;
  path: string;
  type?: "website" | "profile" | "article";
  /** The page's own preview image (1200×630); the site image when omitted. */
  image?: { url: string; alt: string };
}): Metadata {
  const previewTitle = o.title ?? SITE_TITLE;
  const image = o.image ? { ...SITE_IMAGE, ...o.image } : SITE_IMAGE;
  return {
    ...(o.title ? { title: o.title } : {}),
    description: o.description,
    alternates: { canonical: o.path },
    openGraph: {
      type: o.type ?? "website",
      url: o.path,
      siteName: profile.name,
      title: previewTitle,
      description: o.description,
      locale: "en_US",
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: previewTitle,
      description: o.description,
      images: [image],
    },
  };
}
