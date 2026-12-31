// Writes the draft release body to release-out/notes.md from the comparison report, the
// Lighthouse results and the commits since the previous release tag.
// Env: TAG (release/YYYY-MM-DD), STAGE_MODE (staged | preview), STAGED_URL.
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { resumes } from "../src/content/resumes";
import {
  isReleaseTag,
  type LighthouseResult,
  previousReleaseTag,
  releaseNotes,
} from "../src/lib/release";
import { resumeFiles } from "../src/lib/release-compare";

const OUT = "release-out";
const tag = process.env.TAG ?? "";
const mode = process.env.STAGE_MODE === "preview" ? "preview" : "staged";
const stagedUrl = process.env.STAGED_URL ?? "";
if (!isReleaseTag(tag)) throw new Error(`not a release tag: "${tag}"`);
if (!stagedUrl) throw new Error("STAGED_URL is empty");

async function git(args: string[]): Promise<string[]> {
  const p = Bun.spawn(["git", ...args], { stdout: "pipe", stderr: "pipe" });
  const [out, code] = await Promise.all([
    new Response(p.stdout).text(),
    p.exited,
  ]);
  if (code !== 0) throw new Error(`git ${args.join(" ")} exited ${code}`);
  return out.split("\n").filter(Boolean);
}

const readOr = (path: string, fallback: string) =>
  readFile(path, "utf8").catch(() => fallback);

const previousTag = previousReleaseTag(
  await git(["tag", "--list", "release/*"]),
  tag,
);
const commits = await git([
  "log",
  "--oneline",
  previousTag ? `${previousTag}..${tag}` : tag,
]);
const report = (
  await readOr(
    join(OUT, "report.md"),
    "The résumé comparison did not run. Check the workflow.",
  )
).trim();
const lighthouse: LighthouseResult[] = [];
for (const f of (await readdir(OUT).catch(() => [] as string[])).sort())
  if (/^lighthouse-.*\.json$/.test(f))
    lighthouse.push(JSON.parse(await readFile(join(OUT, f), "utf8")));

await writeFile(
  join(OUT, "notes.md"),
  `${releaseNotes({
    tag,
    mode,
    stagedUrl,
    files: resumeFiles(resumes.map((r) => r.id)),
    report,
    lighthouse,
    commits,
    previousTag,
  })}\n`,
);
console.log(`wrote ${join(OUT, "notes.md")}`);
