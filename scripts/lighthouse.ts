// Runs Lighthouse (mobile preset) against a running production server and fails below 95.
// Usage: bun run build && bun run start -p 3100 & bun run lighthouse [url] [--out file.json]
// --out writes { url, scores } for the release notes. LIGHTHOUSE_BYPASS, when set, is sent as the
// x-vercel-protection-bypass header (staged release builds behind Vercel's login).
// Chromium is launched through Playwright: chrome-launcher rewrites paths for Windows
// Chrome under WSL, which drops a stray profile folder into the repo.
import { writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import lighthouse from "lighthouse";
import { parseLighthouseArgs } from "../src/lib/lighthouse-args";

const { url, out, staged } = parseLighthouseArgs(process.argv.slice(2));
const bypass = process.env.LIGHTHOUSE_BYPASS;
const port = 9229;
const browser = await chromium.launch({
  args: [`--remote-debugging-port=${port}`],
});
try {
  const result = await lighthouse(url, {
    port,
    output: "json",
    onlyCategories: ["performance", "accessibility", "best-practices", "seo"],
    // Vercel sends x-robots-tag: noindex on every deployment URL; aryansh.dev itself has no such header.
    ...(staged ? { skipAudits: ["is-crawlable"] } : {}),
    ...(bypass
      ? { extraHeaders: { "x-vercel-protection-bypass": bypass } }
      : {}),
  });
  if (!result) throw new Error("lighthouse returned no result");
  const scores = Object.values(result.lhr.categories).map((c) => ({
    id: c.id,
    score: Math.round((c.score ?? 0) * 100),
  }));
  for (const s of scores) console.log(`${s.id.padEnd(16)} ${s.score}`);
  if (out)
    await writeFile(
      out,
      JSON.stringify({
        url,
        scores: Object.fromEntries(scores.map((s) => [s.id, s.score])),
      }),
    );
  const failing = scores.filter((s) => s.score < 95);
  if (failing.length) {
    const audits = Object.values(result.lhr.audits)
      .filter(
        (a) =>
          a.score !== null &&
          a.score < 0.9 &&
          a.scoreDisplayMode !== "informative",
      )
      .map((a) => `- ${a.id}: ${a.displayValue ?? a.score}`);
    console.log(
      `\nbelow 95: ${failing.map((f) => f.id).join(", ")}\n${audits.slice(0, 15).join("\n")}`,
    );
    process.exitCode = 1;
  }
} finally {
  await browser.close();
}
