import type { MetadataRoute } from "next";
import { robotsFor } from "@/lib/site-routes";

/** Read at build: each Vercel deployment builds with its own VERCEL_ENV. */
export default function robots(): MetadataRoute.Robots {
  return robotsFor(process.env.VERCEL_ENV);
}
