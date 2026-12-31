// Vendors the static TTF fonts the link-preview images use (src/app/_og/fonts). Satori, behind
// next/og, needs TTF/OTF/WOFF data, and fetching fonts during the build would make the build
// depend on the network. Re-run only to change a font: bun run vendor:og-fonts
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const OUT = join(import.meta.dir, "../src/app/_og/fonts");
const FONTS = [
  { family: "Inter Tight", weight: 700, file: "InterTight-700.ttf" },
  { family: "IBM Plex Sans", weight: 400, file: "IBMPlexSans-400.ttf" },
  { family: "IBM Plex Mono", weight: 500, file: "IBMPlexMono-500.ttf" },
];

const OFL = `The fonts in this folder are licensed under the SIL Open Font License, Version 1.1:
Inter Tight (Copyright The Inter Project Authors), IBM Plex Sans and IBM Plex Mono
(Copyright IBM Corp.). Full licence text: https://openfontlicense.org/open-font-license-official-text/
Downloaded from Google Fonts by scripts/vendor-og-fonts.ts.
`;

await mkdir(OUT, { recursive: true });
for (const f of FONTS) {
  // With no browser user agent, the CSS API answers with plain TrueType URLs.
  const css = await (
    await fetch(
      `https://fonts.googleapis.com/css2?family=${f.family.replaceAll(" ", "+")}:wght@${f.weight}`,
    )
  ).text();
  const url = css.match(/url\((https:[^)]+\.ttf)\)/)?.[1];
  if (!url) throw new Error(`no TTF url for ${f.family} ${f.weight}`);
  const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer());
  await writeFile(join(OUT, f.file), bytes);
  console.log(`${f.file}  ${bytes.length} bytes`);
}
await writeFile(join(OUT, "OFL.txt"), OFL);
