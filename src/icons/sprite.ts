import { LOGO_SKILLS, type LogoSource, logoFor, spriteId } from "./registry";
import { USES_LOGO_NAMES, usesLogoFor, usesLogoId } from "./uses-logos";

function symbol(id: string, logo: LogoSource | undefined): string {
  if (!logo) return "";
  return logo.kind === "si"
    ? `<symbol id="${id}" viewBox="0 0 24 24"><path d="${logo.path}"/></symbol>`
    : `<symbol id="${id}" viewBox="${logo.viewBox}">${logo.body}</symbol>`;
}

const wrap = (symbols: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg">${symbols}</svg>`;

/** All skill logos as one SVG sprite, served at /logos.svg; each drawing once, under its spriteId. */
export function buildSprite(): string {
  const seen = new Set<string>();
  return wrap(
    LOGO_SKILLS.map((n) => {
      const id = spriteId(n);
      if (seen.has(id)) return "";
      seen.add(id);
      return symbol(id, logoFor(n));
    }).join(""),
  );
}

/** The /uses tool logos, served separately at /uses-logos.svg so the home sprite stays small. */
export function buildUsesSprite(): string {
  return wrap(
    USES_LOGO_NAMES.map((n) => symbol(usesLogoId(n), usesLogoFor(n))).join(""),
  );
}
