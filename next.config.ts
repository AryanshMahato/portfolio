import type { NextConfig } from "next";
import { resumes } from "./src/content/resumes";
import { analyticsRewrites } from "./src/lib/analytics-config";
import { resumeFileHeaders, resumeRewrites } from "./src/lib/resume-files";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Don't let `next dev` write an AGENTS.md; CLAUDE.md carries the one useful line.
  agentRules: false,
  transpilePackages: ["@aryansh/diagram"],
  partialPrefetching: true,
  // Résumé files are generated into public/resumes by scripts/build-resumes.ts before every build.
  async headers() {
    return resumeFileHeaders(resumes);
  },
  async rewrites() {
    return [...resumeRewrites(resumes), ...analyticsRewrites()];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
