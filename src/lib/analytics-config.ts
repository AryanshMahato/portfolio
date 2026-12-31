// When the site loads analytics, and the rewrites that forward it through the site's own domain.
// No imports: next.config.ts loads this module, and the @/ alias is not available there.

/** Where the tracker script and its event data are served from on the site. */
export const ANALYTICS_PATH = "/_a";

/** Analytics runs only on production builds with a website ID; previews, dev and tests send nothing. */
export function analyticsConfig(env: {
  VERCEL_ENV?: string;
  UMAMI_WEBSITE_ID?: string;
}): { websiteId: string } | null {
  const websiteId = env.UMAMI_WEBSITE_ID?.trim();
  if (env.VERCEL_ENV !== "production" || !websiteId) return null;
  return { websiteId };
}

/**
 * next.config rewrites: the Umami Cloud script, and the address it posts events to
 * (`<data-host-url>/api/send`; Umami Cloud's own default is gateway.umami.is).
 */
export function analyticsRewrites() {
  return [
    {
      source: `${ANALYTICS_PATH}/script.js`,
      destination: "https://cloud.umami.is/script.js",
    },
    {
      source: `${ANALYTICS_PATH}/api/send`,
      destination: "https://gateway.umami.is/api/send",
    },
  ];
}
