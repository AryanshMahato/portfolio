// Live preview: bun run diagram:preview [files...] [--config path]
// Re-renders on every request; the page reloads when a file changes.
import { existsSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { DEFAULT_CONFIG, type HostConfig } from "../src/config";
import { previewPage } from "./page";

const args = process.argv.slice(2);
const at = args.indexOf("--config");
const configPath =
  at >= 0 ? resolve(args[at + 1]) : resolve("diagram.config.ts");
const files = args.filter(
  (a, i) => a !== "--config" && args[i - 1] !== "--config",
);
if (!files.length)
  files.push(
    join(import.meta.dirname, "..", "fixtures", "kitchen-sink.diagram"),
  );

// Without a host config, `logo:` refs draw a placeholder square so sample files still render.
const PLACEHOLDER = {
  viewBox: "0 0 24 24",
  body: '<rect x="3" y="3" width="18" height="18" rx="4"/>',
};
const config: HostConfig = existsSync(configPath)
  ? ((await import(configPath)).default as HostConfig)
  : { ...DEFAULT_CONFIG, images: { logo: () => PLACEHOLDER } };

const built = await Bun.build({
  entrypoints: [join(import.meta.dirname, "..", "src", "enhance.ts")],
  target: "browser",
});
const enhanceJs = await built.outputs[0].text();
const script = `${enhanceJs.replace(/export\s*\{[^}]*\};?\s*$/, "")}\ndocument.querySelectorAll(".pv-fig").forEach(enhance);`;

const RESERVED = new Set([3000, 3001, 3100]);
let port = Number(process.env.PORT ?? 4173);
for (;;) {
  if (RESERVED.has(port)) {
    port++;
    continue;
  }
  try {
    Bun.serve({
      port,
      // Local only: diagram sources are not served to the network.
      hostname: "127.0.0.1",
      async fetch(req) {
        const url = new URL(req.url);
        if (url.pathname === "/__v")
          return new Response(files.map((f) => statSync(f).mtimeMs).join(","));
        const page = await previewPage(
          files.map((f) => ({ path: f, source: readFileSync(f, "utf8") })),
          config,
          script,
        );
        return new Response(page, {
          headers: { "content-type": "text/html; charset=utf-8" },
        });
      },
    });
    break;
  } catch {
    port++;
  }
}
console.log(
  `diagram preview on http://localhost:${port} (${files.length} file${files.length > 1 ? "s" : ""}, config: ${existsSync(configPath) ? configPath : "default"})`,
);
