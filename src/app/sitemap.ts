import type { MetadataRoute } from "next";
import { profile } from "@/content";
import { pageRoutes } from "@/lib/site-routes";

/** Every page. No lastModified: no page has a true date, and a build date would change each deploy. */
export default function sitemap(): MetadataRoute.Sitemap {
  return pageRoutes().map((route) => ({
    url: route === "/" ? `${profile.url}/` : `${profile.url}${route}`,
    ...(route === "/" ? { priority: 1 } : {}),
  }));
}
