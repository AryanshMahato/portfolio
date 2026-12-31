import { machineRoutes, pageRoutes } from "../../src/lib/site-routes";

/**
 * Every page route, from the same list as the sitemap (src/lib/site-routes.ts). Route-wide specs
 * (discretion, console, seo) and scripts/console-probe.ts use it.
 */
export const routes: string[] = pageRoutes();

/** The machine-readable files: /resume.md, /resume.json, /llms.txt, /llms-full.txt. */
export { machineRoutes };
