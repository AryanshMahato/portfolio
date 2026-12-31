/** Top-level pages that exist. Add a section here when its route lands (a test checks src/app). */
export const LIVE_SECTIONS = [
  "/",
  "/work",
  "/uses",
  "/blog",
  "/contact",
  "/resumes",
] as const;

/**
 * Whether a link may be prefetched: only same-site pages that exist. Planned pages
 * would prefetch a 404, and every request for a case study (/work/<slug>) or a résumé
 * (/resumes/<id>) runs src/proxy.ts, so prefetching those would spend proxy invocations.
 */
export function prefetchable(href: string): boolean {
  if (!href.startsWith("/")) return false;
  const path = href.split(/[?#]/)[0];
  if (/^\/(work|resumes)\/[^/]+/.test(path)) return false;
  return LIVE_SECTIONS.some(
    (s) => path === s || (s !== "/" && path.startsWith(`${s}/`)),
  );
}
