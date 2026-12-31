/**
 * scripts/lighthouse.ts arguments, in any order: an optional URL, `--out <file>`, and `--staged`
 * for a staged Vercel build (Vercel marks every deployment URL noindex, so the crawlability audit
 * is skipped there).
 */
export function parseLighthouseArgs(argv: string[]): {
  url: string;
  out?: string;
  staged?: boolean;
} {
  const outAt = argv.indexOf("--out");
  const out = outAt >= 0 ? argv[outAt + 1] : undefined;
  const skip = outAt >= 0 ? outAt + 1 : -1;
  const url =
    argv.find((a, i) => !a.startsWith("--") && i !== skip) ??
    "http://localhost:3100/";
  return {
    url,
    ...(out ? { out } : {}),
    ...(argv.includes("--staged") ? { staged: true } : {}),
  };
}
