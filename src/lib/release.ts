// Release logic: tag names, résumé comparison results and the draft release notes. Pure: the
// scripts in scripts/ do the downloading, rendering and git calls and pass the data in.

const TAG = /^release\/(\d{4}-\d{2}-\d{2})(?:-(\d+))?$/;

/** `release/YYYY-MM-DD`, or `release/YYYY-MM-DD-N` for another release the same day. */
export function isReleaseTag(tag: string): boolean {
  return TAG.test(tag);
}

/** Sort key: date, then the same-day number (none = 1), compared as numbers. */
function tagKey(tag: string): [string, number] {
  const m = TAG.exec(tag);
  return m ? [m[1], m[2] ? Number(m[2]) : 1] : ["", 0];
}

function compareTags(a: string, b: string): number {
  const [da, na] = tagKey(a);
  const [db, nb] = tagKey(b);
  return da === db ? na - nb : da < db ? -1 : 1;
}

/** The latest release tag before `current`, or null for the first release. */
export function previousReleaseTag(
  tags: string[],
  current: string,
): string | null {
  const earlier = tags
    .filter((t) => isReleaseTag(t) && compareTags(t, current) < 0)
    .sort(compareTags);
  return earlier.at(-1) ?? null;
}

const startsWith = (bytes: Uint8Array, sig: number[]) =>
  sig.every((b, i) => bytes[i] === b);

/** A PDF starts with `%PDF-`. */
export function isPdf(bytes: Uint8Array): boolean {
  return startsWith(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d]);
}

/** A Word file is a zip: it starts with `PK\x03\x04`. */
export function isDocx(bytes: Uint8Array): boolean {
  return startsWith(bytes, [0x50, 0x4b, 0x03, 0x04]);
}

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&apos;": "'",
};

/** The readable text of a Word document's `word/document.xml`, one paragraph per line. */
export function docxText(xml: string): string {
  return xml
    .replace(/<w:tab\/>/g, "\t")
    .replace(/<\/w:p>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&(amp|lt|gt|quot|apos);/g, (e) => ENTITIES[e])
    .split("\n")
    .map((l) => l.trimEnd())
    .join("\n")
    .trim();
}

/** 1-based page numbers whose rendered content differs, including added or removed pages. */
export function changedPages(oldPages: string[], newPages: string[]): number[] {
  const n = Math.max(oldPages.length, newPages.length);
  const changed: number[] = [];
  for (let i = 0; i < n; i++)
    if (oldPages[i] !== newPages[i]) changed.push(i + 1);
  return changed;
}

export type ResumeFile = {
  variant: string;
  format: "pdf" | "docx";
  /** Served path, e.g. /resumes/polyglot.pdf */
  path: string;
};

export type FileResult = ResumeFile &
  (
    | { status: "new" }
    | { status: "unchanged" }
    | { status: "changed"; pages?: number[] }
  );

/** One markdown bullet per résumé file. */
export function resumeReport(results: FileResult[]): string {
  return results
    .map((r) => {
      const name = `\`${r.path}\``;
      if (r.status === "new") return `- ${name}: new, nothing to compare`;
      if (r.status === "unchanged") return `- ${name}: unchanged`;
      return r.pages
        ? `- ${name}: **changed** (pages ${r.pages.join(", ")})`
        : `- ${name}: **changed** (text diff attached)`;
    })
    .join("\n");
}

export type LighthouseResult = { url: string; scores: Record<string, number> };

const CATEGORIES = ["performance", "accessibility", "best-practices", "seo"];

function lighthouseSection(results: LighthouseResult[]): string {
  if (!results.length)
    return "> **Warning:** Lighthouse did not report any scores. Check the run before promoting.";
  const rows = results.map((r) => {
    const path = new URL(r.url).pathname;
    return `| ${path} | ${CATEGORIES.map((c) => r.scores[c] ?? "?").join(" | ")} |`;
  });
  const low = results.some((r) =>
    CATEGORIES.some((c) => (r.scores[c] ?? 0) < 95),
  );
  return [
    "| Page | Performance | Accessibility | Best practices | SEO |",
    "| --- | --- | --- | --- | --- |",
    ...rows,
    ...(low
      ? ["", "> **Warning:** Lighthouse is below 95 on at least one page."]
      : []),
  ].join("\n");
}

/** The draft GitHub Release body. */
export function releaseNotes(input: {
  tag: string;
  mode: "staged" | "preview";
  stagedUrl: string;
  files: ResumeFile[];
  report: string;
  lighthouse: LighthouseResult[];
  commits: string[];
  previousTag: string | null;
}): string {
  const base = input.stagedUrl.replace(/\/$/, "");
  const promote =
    input.mode === "staged"
      ? "This is a staged production build: Promote moves the domain without rebuilding, so what you check here is what goes live."
      : "This is a preview build: Promote rebuilds it for production from the same commit.";
  return [
    `## ${input.tag}`,
    "",
    `Staged site: ${base}`,
    "",
    promote,
    "",
    "### Résumés on the staged site",
    "",
    ...input.files.map((f) => `- ${base}${f.path}`),
    "",
    "### Compared with the live site",
    "",
    input.report,
    "",
    "### Lighthouse (mobile)",
    "",
    "SEO skips the crawlability check: Vercel marks every deployment URL noindex, which aryansh.dev does not inherit.",
    "",
    lighthouseSection(input.lighthouse),
    "",
    input.previousTag
      ? `### Changes since ${input.previousTag}`
      : "### First release",
    "",
    ...input.commits.map((c) => `- ${c}`),
    "",
    "### Left to do",
    "",
    "1. Promote this deployment in Vercel.",
    "2. Publish this release.",
  ].join("\n");
}
