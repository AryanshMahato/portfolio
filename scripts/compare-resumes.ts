// Compares the résumés of the staged build (the files that will ship, phone included) with the
// live ones, for the draft release. Writes everything into release-out/:
// report.md, report.json, changed page images (<id>-p<N>-old.png / -new.png) and Word diffs.
// Needs `pdftoppm` (poppler-utils), `unzip` and `diff` when a live file exists to compare with.
// Usage: STAGED_URL=https://<deployment>.vercel.app bun scripts/compare-resumes.ts
// (RESUMES_BASE_URL overrides the live site; VERCEL_AUTOMATION_BYPASS_SECRET, when set, is sent
// to the staged deployment only.)
import { createHash } from "node:crypto";
import {
  copyFile,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { profile } from "../src/content/profile";
import { resumes } from "../src/content/resumes";
import { docxText, resumeReport } from "../src/lib/release";
import {
  type CompareDeps,
  compareFile,
  resumeFiles,
} from "../src/lib/release-compare";

const OUT = "release-out";
const base = (process.env.RESUMES_BASE_URL ?? profile.url).replace(/\/$/, "");
const staged = (process.env.STAGED_URL ?? "").trim().replace(/\/$/, "");
if (!/^https?:\/\//.test(staged)) {
  console.error(
    "STAGED_URL must be the staged deployment's URL (https://...). Nothing compared.",
  );
  process.exit(1);
}
const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET?.trim();
const work = await mkdtemp(join(tmpdir(), "resumes-"));

async function run(cmd: string[], okCodes = [0]): Promise<string> {
  const p = Bun.spawn(cmd, { stdout: "pipe", stderr: "pipe" });
  const [out, err, code] = await Promise.all([
    new Response(p.stdout).text(),
    new Response(p.stderr).text(),
    p.exited,
  ]);
  if (!okCodes.includes(code))
    throw new Error(`${cmd[0]} exited ${code}: ${err}`);
  return out;
}

const deps: CompareDeps = {
  async fetchLive(path) {
    const res = await fetch(`${base}${path}`, { redirect: "follow" });
    return {
      status: res.status,
      bytes: new Uint8Array(await res.arrayBuffer()),
    };
  },
  async fetchNew(path) {
    const res = await fetch(`${staged}${path}`, {
      redirect: "follow",
      headers: bypass ? { "x-vercel-protection-bypass": bypass } : {},
    });
    return {
      status: res.status,
      bytes: new Uint8Array(await res.arrayBuffer()),
    };
  },
  async renderPages(pdf, label) {
    const dir = join(work, label);
    await mkdir(dir, { recursive: true });
    const input = join(dir, "in.pdf");
    await writeFile(input, pdf);
    await run(["pdftoppm", "-r", "72", "-png", input, join(dir, "p")]);
    const files = (await readdir(dir))
      .filter((f) => f.endsWith(".png"))
      .sort(
        (a, b) =>
          Number(a.match(/(\d+)\.png$/)?.[1]) -
          Number(b.match(/(\d+)\.png$/)?.[1]),
      )
      .map((f) => join(dir, f));
    const hashes = await Promise.all(
      files.map(async (f) =>
        createHash("sha256")
          .update(await readFile(f))
          .digest("hex"),
      ),
    );
    return { hashes, files };
  },
  async extractDocx(docx) {
    const file = join(work, `doc-${crypto.randomUUID()}.docx`);
    await writeFile(file, docx);
    return docxText(await run(["unzip", "-p", file, "word/document.xml"]));
  },
  async writeDiff(name, oldText, newText) {
    const a = join(work, `${name}.old.txt`);
    const b = join(work, `${name}.new.txt`);
    await writeFile(a, `${oldText}\n`);
    await writeFile(b, `${newText}\n`);
    const diff = await run(
      [
        "diff",
        "-u",
        "--label",
        `live/${name}`,
        "--label",
        `release/${name}`,
        a,
        b,
      ],
      [0, 1],
    );
    await writeFile(join(OUT, `${name}.diff`), diff);
  },
  async keepPages(variant, side, pages, files) {
    for (const p of pages) {
      const src = files[p - 1];
      if (src) await copyFile(src, join(OUT, `${variant}-p${p}-${side}.png`));
    }
  },
};

await mkdir(OUT, { recursive: true });
try {
  const results = [];
  for (const file of resumeFiles(resumes.map((r) => r.id))) {
    const r = await compareFile(file, deps);
    console.log(`${file.path}: ${r.status}`);
    results.push(r);
  }
  await writeFile(join(OUT, "report.json"), JSON.stringify(results, null, 2));
  await writeFile(join(OUT, "report.md"), `${resumeReport(results)}\n`);
} finally {
  await rm(work, { recursive: true, force: true });
}
