import { describe, expect, it } from "vitest";
import { analyticsConfig, analyticsRewrites } from "./analytics-config";

describe("analyticsConfig", () => {
  it("is on for a production build with a website ID", () => {
    expect(
      analyticsConfig({ VERCEL_ENV: "production", UMAMI_WEBSITE_ID: "abc" }),
    ).toEqual({ websiteId: "abc" });
  });

  it("is off for previews, dev, local builds and a missing ID", () => {
    for (const env of [
      { VERCEL_ENV: "preview", UMAMI_WEBSITE_ID: "abc" },
      { VERCEL_ENV: "development", UMAMI_WEBSITE_ID: "abc" },
      { UMAMI_WEBSITE_ID: "abc" },
      { VERCEL_ENV: "production" },
      { VERCEL_ENV: "production", UMAMI_WEBSITE_ID: "  " },
    ])
      expect(analyticsConfig(env)).toBeNull();
  });
});

describe("analyticsRewrites", () => {
  it("forwards the script and the event data through /_a", () => {
    expect(analyticsRewrites()).toEqual([
      {
        source: "/_a/script.js",
        destination: "https://cloud.umami.is/script.js",
      },
      {
        source: "/_a/api/send",
        destination: "https://gateway.umami.is/api/send",
      },
    ]);
  });
});
