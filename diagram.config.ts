// Host config for @aryansh/diagram: the site's fonts, logos, widths and (for the preview) theme.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { defineConfig, type InlineImage } from "@aryansh/diagram";
import { logoFor, logoId, REGISTERED } from "./src/icons/registry";

/** `logo:<slug>` where slug is the registry's logo id without its `logo-` prefix (logo:aws). */
function logo(slug: string): InlineImage | undefined {
  const name = REGISTERED.find((n) => logoId(n) === `logo-${slug}`);
  const src = name ? logoFor(name) : undefined;
  if (!src) return undefined;
  return src.kind === "si"
    ? { viewBox: "0 0 24 24", body: `<path d="${src.path}"/>` }
    : { viewBox: src.viewBox, body: src.body };
}

/**
 * The site's theme tokens and their `--dg-*` mapping: every top-level `:root` rule of
 * globals.css (both themes), plus the font variables next/font sets on the real site.
 */
function siteTheme(): string {
  const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
  const roots = css.match(/^:root[^{]*\{[^{}]*\}/gm) ?? [];
  return `${roots.join("\n")}\n:root{--font-plex-mono:"IBM Plex Mono";--font-plex-sans:"IBM Plex Sans"}`;
}

export default defineConfig({
  fonts: {
    mono: {
      family: "var(--font-plex-mono), ui-monospace, monospace",
      advance: 0.6,
    },
    sans: {
      family: "var(--font-plex-sans), system-ui, sans-serif",
      advance: 0.56,
    },
  },
  defaultFont: "mono",
  images: { logo },
  // A 360px phone minus the page gutters.
  narrowest: 324,
  // The wide layout shows wherever its labels stay at 11px or more (home cards are ~600px).
  switchMin: 0,
  // The preview's theme: read from the site's own stylesheet when the preview asks for it.
  get themeCss() {
    return siteTheme();
  },
});
