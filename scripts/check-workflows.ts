// Asserts the facts the release flow depends on (see docs/releasing.md):
// pushes to main deploy nothing, only release/* tags stage a build, the build is staged (not live),
// and the draft release still appears when Lighthouse fails. Exits non-zero listing every failure.
import { readFile } from "node:fs/promises";

type Step = {
  name?: string;
  run?: string;
  uses?: string;
  with?: Record<string, unknown>;
  env?: Record<string, string>;
};
type Job = {
  needs?: string | string[];
  if?: string;
  outputs?: Record<string, string>;
  permissions?: Record<string, string>;
  steps?: Step[];
};
type Workflow = {
  on?: Record<string, unknown>;
  env?: Record<string, string>;
  concurrency?: unknown;
  permissions?: Record<string, string>;
  jobs?: Record<string, Job>;
};

const failures: string[] = [];
const expect = (ok: unknown, message: string) => {
  if (!ok) failures.push(message);
};

async function load(
  path: string,
): Promise<{ text: string; doc: Workflow } | null> {
  try {
    const text = await readFile(path, "utf8");
    return { text, doc: Bun.YAML.parse(text) as Workflow };
  } catch {
    failures.push(`${path} is missing or not valid YAML`);
    return null;
  }
}

const needs = (j?: Job) => (j?.needs === undefined ? [] : [j.needs].flat());
const runs = (j?: Job) => (j?.steps ?? []).map((s) => s.run ?? "").join("\n");

// vercel.json: automatic Git deployments off.
try {
  const vercel = JSON.parse(await readFile("vercel.json", "utf8"));
  expect(
    vercel.git?.deploymentEnabled === false,
    "vercel.json: git.deploymentEnabled must be false",
  );
  expect(
    vercel.framework === "nextjs",
    'vercel.json: framework must be "nextjs" (the Vercel project still has the old site\'s build settings)',
  );
} catch {
  failures.push("vercel.json is missing or not valid JSON");
}

const ci = await load(".github/workflows/ci.yml");
if (ci) {
  const push = ci.doc.on?.push as { branches?: string[] } | undefined;
  expect(push?.branches?.includes("main"), "ci.yml: must run on push to main");
  expect(
    ci.doc.on && "pull_request" in ci.doc.on,
    "ci.yml: must run on pull_request",
  );
  const all = Object.values(ci.doc.jobs ?? {})
    .map(runs)
    .join("\n");
  for (const cmd of [
    "bun run check",
    "bun run test",
    "bun run check:workflows",
  ])
    expect(all.includes(cmd), `ci.yml: must run "${cmd}"`);
  expect(!/vercel/i.test(all), "ci.yml: must not deploy (no vercel commands)");
}

const rel = await load(".github/workflows/release.yml");
if (rel) {
  const { doc, text } = rel;
  const on = doc.on ?? {};
  const push = on.push as { tags?: string[]; branches?: string[] } | undefined;
  expect(
    Object.keys(on).length === 1 &&
      push?.tags?.length === 1 &&
      push.tags[0] === "release/*" &&
      !push.branches,
    'release.yml: the only trigger must be push.tags ["release/*"]',
  );
  expect(
    doc.concurrency,
    "release.yml: concurrency must be set (one release at a time)",
  );
  expect(
    doc.env?.STAGE_MODE === "staged",
    "release.yml: env STAGE_MODE must be staged",
  );
  expect(
    doc.permissions?.contents === "read",
    "release.yml: top-level contents permission must be read",
  );
  const jobs = doc.jobs ?? {};
  for (const j of ["verify", "stage", "compare", "lighthouse", "draft"])
    expect(jobs[j], `release.yml: job "${j}" is missing`);
  const firstRun = (jobs.verify?.steps ?? []).find((s) => s.run)?.run ?? "";
  expect(
    firstRun.includes("release/[0-9]{4}-[0-9]{2}-[0-9]{2}"),
    "release.yml: verify's first run step must validate the tag name",
  );
  expect(
    needs(jobs.stage).includes("verify"),
    "release.yml: stage must need verify",
  );
  const stageRun = runs(jobs.stage);
  expect(
    stageRun.includes("--skip-domain") && stageRun.includes("--prod"),
    "release.yml: stage must deploy with --prod --skip-domain",
  );
  expect(
    !/--prebuilt|vercel pull/.test(stageRun),
    "release.yml: stage must build on Vercel (no --prebuilt, no vercel pull)",
  );
  expect(
    jobs.stage?.outputs?.url,
    "release.yml: stage must expose an output named url",
  );
  expect(
    stageRun.includes("vercel inspect") && /aryansh\\.dev/.test(stageRun),
    "release.yml: stage must check with vercel inspect that aryansh.dev was not assigned",
  );
  expect(
    (runs(jobs.lighthouse).match(/lighthouse\.ts[^\n]*--staged/g) ?? [])
      .length >= 2,
    "release.yml: every Lighthouse run on the staged URL must pass --staged",
  );
  expect(
    needs(jobs.lighthouse).includes("stage"),
    "release.yml: lighthouse must need stage",
  );
  for (const n of ["stage", "compare", "lighthouse"])
    expect(needs(jobs.draft).includes(n), `release.yml: draft must need ${n}`);
  // The résumés carry the phone from Vercel's environment, so compare reads the staged build's
  // files (exactly what ships) instead of building its own copies without the phone.
  expect(
    needs(jobs.compare).includes("stage"),
    "release.yml: compare must need stage",
  );
  expect(
    !runs(jobs.compare).includes("build:resumes"),
    "release.yml: compare must not build résumés itself (they would lack the phone)",
  );
  expect(
    (jobs.compare?.steps ?? []).some(
      (s) =>
        (s.run ?? "").includes("compare-resumes") &&
        s.env?.STAGED_URL === `\${{ needs.stage.outputs.url }}`,
    ),
    "release.yml: the compare-resumes step must get STAGED_URL from needs.stage.outputs.url",
  );
  expect(
    jobs.draft?.if?.includes("always()") &&
      jobs.draft.if.includes("needs.stage.result == 'success'"),
    "release.yml: draft must run even if lighthouse fails, but only after a successful stage",
  );
  for (const [name, job] of Object.entries(jobs))
    expect(
      name === "draft"
        ? job.permissions?.contents === "write"
        : job.permissions?.contents !== "write",
      `release.yml: only draft may have contents: write (job ${name})`,
    );
  for (const s of ["VERCEL_TOKEN", "VERCEL_ORG_ID", "VERCEL_PROJECT_ID"]) {
    expect(
      text.includes(`\${{ secrets.${s} }}`),
      `release.yml: ${s} must come from secrets.${s}`,
    );
    expect(
      !new RegExp(`${s}:\\s*(?!\\$\\{\\{\\s*secrets\\.)\\S`).test(text),
      `release.yml: ${s} must only be set from secrets`,
    );
  }
}

// Every action runs on Node 24: older majors of these actions still target the deprecated Node 20.
const minMajor: Record<string, number> = {
  "actions/checkout": 7,
  "actions/upload-artifact": 7,
  "actions/download-artifact": 8,
};
for (const file of [
  ".github/workflows/ci.yml",
  ".github/workflows/release.yml",
  ".github/workflows/docs-links.yml",
]) {
  const text = await readFile(file, "utf8").catch(() => "");
  for (const m of text.matchAll(/uses:\s*([\w-]+\/[\w-]+)@v(\d+)/g)) {
    const min = minMajor[m[1]];
    expect(
      min === undefined || Number(m[2]) >= min,
      `${file}: ${m[1]}@v${m[2]} is older than v${min} (Node 20)`,
    );
  }
}

if (failures.length) {
  console.error(failures.map((f) => `- ${f}`).join("\n"));
  process.exit(1);
}
console.log("workflows ok");
