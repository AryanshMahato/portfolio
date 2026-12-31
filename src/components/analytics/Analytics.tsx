import Script from "next/script";
import { profile } from "@/content";
import { ANALYTICS_PATH, analyticsConfig } from "@/lib/analytics-config";
import { TrackClicks } from "./TrackClicks";

/**
 * The Umami tracker, served through the site's own domain (next.config rewrites), on production
 * builds with a website ID only. The click listener is always there; without the tracker it does
 * nothing.
 */
export function Analytics() {
  // Read at build: each Vercel deployment builds with its own VERCEL_ENV.
  const config = analyticsConfig({
    VERCEL_ENV: process.env.VERCEL_ENV,
    UMAMI_WEBSITE_ID: process.env.UMAMI_WEBSITE_ID,
  });
  const site = new URL(profile.url);
  return (
    <>
      <TrackClicks />
      {config ? (
        <Script
          src={`${ANALYTICS_PATH}/script.js`}
          strategy="afterInteractive"
          data-website-id={config.websiteId}
          data-host-url={`${site.origin}${ANALYTICS_PATH}`}
          data-domains={site.hostname}
          data-exclude-hash="true"
          data-do-not-track="true"
        />
      ) : null}
    </>
  );
}
