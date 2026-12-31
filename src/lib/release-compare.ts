// Compares one résumé file of the staged build with the live one. The I/O (downloads, rendering,
// unzip, diff) is passed in, so scripts/compare-resumes.ts wires real tools and tests use fakes.
import {
  changedPages,
  type FileResult,
  isDocx,
  isPdf,
  type ResumeFile,
} from "./release";

export type CompareDeps = {
  fetchLive(path: string): Promise<{ status: number; bytes: Uint8Array }>;
  /** The same path on the staged deployment: the file that will ship. */
  fetchNew(path: string): Promise<{ status: number; bytes: Uint8Array }>;
  /** Renders every page to PNG; `label` names the files (e.g. `go-old`). */
  renderPages(
    pdf: Uint8Array,
    label: string,
  ): Promise<{ hashes: string[]; files: string[] }>;
  extractDocx(docx: Uint8Array): Promise<string>;
  writeDiff(name: string, oldText: string, newText: string): Promise<void>;
  /** Keeps the rendered images of the given pages for the release. */
  keepPages(
    variant: string,
    side: "old" | "new",
    pages: number[],
    files: string[],
  ): Promise<void>;
};

/** The PDF and Word file of each variant, in content order. */
export function resumeFiles(variantIds: string[]): ResumeFile[] {
  return variantIds.flatMap((variant) =>
    (["pdf", "docx"] as const).map((format) => ({
      variant,
      format,
      path: `/resumes/${variant}.${format}`,
    })),
  );
}

export async function compareFile(
  file: ResumeFile,
  deps: CompareDeps,
): Promise<FileResult> {
  const looksRight = file.format === "pdf" ? isPdf : isDocx;
  // The staged build must serve every file: a missing one is a broken release, never "unchanged".
  const fresh = await deps.fetchNew(file.path);
  if (fresh.status !== 200 || !looksRight(fresh.bytes))
    throw new Error(
      `staged build has no valid ${file.path} (status ${fresh.status})`,
    );
  const staged = fresh.bytes;
  const live = await deps.fetchLive(file.path);
  // The old site may answer unknown paths with an HTML page: that is "new", not an error.
  if (live.status !== 200 || !looksRight(live.bytes))
    return { ...file, status: "new" };

  if (file.format === "docx") {
    const oldText = await deps.extractDocx(live.bytes);
    const newText = await deps.extractDocx(staged);
    if (oldText === newText) return { ...file, status: "unchanged" };
    await deps.writeDiff(`${file.variant}.docx`, oldText, newText);
    return { ...file, status: "changed" };
  }

  const before = await deps.renderPages(live.bytes, `${file.variant}-old`);
  const after = await deps.renderPages(staged, `${file.variant}-new`);
  const pages = changedPages(before.hashes, after.hashes);
  if (!pages.length) return { ...file, status: "unchanged" };
  await deps.keepPages(file.variant, "old", pages, before.files);
  await deps.keepPages(file.variant, "new", pages, after.files);
  return { ...file, status: "changed", pages };
}
