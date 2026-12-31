/**
 * Checks every skill `docs` URL and every /uses URL loads. Prints each URL that does not end in a 2xx, exits 1 if any.
 * Run: bun scripts/check-docs-urls.ts
 */
import { skills } from "../src/content/skills";
import { uses } from "../src/content/uses";

const UA =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const POOL = 4;
// Hosts that answer 403 to any non-browser client but load in a real browser (checked in Chromium).
const BOT_PROTECTED = new Set(["dev.mysql.com"]);

async function status(url: string, retries = 1): Promise<string> {
  try {
    const res = await fetch(url, {
      redirect: "follow",
      headers: { "User-Agent": UA, Accept: "text/html" },
      signal: AbortSignal.timeout(20_000),
    });
    await res.body?.cancel();
    if (res.status === 403 && BOT_PROTECTED.has(new URL(url).host)) return "ok";
    return res.ok ? "ok" : String(res.status);
  } catch (e) {
    // One retry: some docs hosts reset or stall connections intermittently.
    if (retries > 0) return status(url, retries - 1);
    return e instanceof Error ? e.name : "error";
  }
}

const queue = [
  ...skills.flatMap((s) => (s.docs ? [[s.name, s.docs]] : [])),
  ...uses.flatMap((c) =>
    c.items.flatMap((i) => (i.url ? [[`uses: ${i.name}`, i.url]] : [])),
  ),
];
const failures: string[] = [];
await Promise.all(
  Array.from({ length: POOL }, async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const [name, url] = job;
      const result = await status(url);
      if (result !== "ok") failures.push(`${result}\t${name}\t${url}`);
    }
  }),
);

for (const f of failures.sort()) console.log(f);
console.log(`${failures.length} failing`);
process.exit(failures.length ? 1 : 0);
