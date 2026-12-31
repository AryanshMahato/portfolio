/**
 * The AM monogram behind the favicons (src/app/icon.tsx as SVG, src/app/icon1.tsx as a 32px
 * PNG) and the Apple touch icon (src/app/apple-icon.tsx): a filled accent square with the
 * letters drawn as strokes, not text, so no font loads and it stays sharp at 16 px. One source
 * for every size.
 */

/** The dark theme's --accent and --bg (src/app/globals.css); a test keeps them in step. */
export const MONOGRAM_COLORS = { fill: "#c6f24e", ink: "#080b10" } as const;

// 32-unit grid. A: flat-topped legs and a crossbar. M: two stems meeting in a V.
const A = "M4 24.5 L7.9 7.5 H10.1 L14 24.5 M5.9 18.5 H12.1";
const M = "M18.5 24.5 V7.5 L23.25 16.5 L28 7.5 V24.5";

export function monogramSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="${MONOGRAM_COLORS.fill}"/><path d="${A} ${M}" fill="none" stroke="${MONOGRAM_COLORS.ink}" stroke-width="3" stroke-linejoin="miter" stroke-miterlimit="2"/></svg>`;
}

export function monogramDataUri(): string {
  return `data:image/svg+xml,${encodeURIComponent(monogramSvg())}`;
}
