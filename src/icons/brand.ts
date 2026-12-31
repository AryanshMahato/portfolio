import type { CSSProperties } from "react";

/** Panel colours from globals.css (`--panel`), the background logos sit on. */
export const PANEL = { dark: "#0d121a", light: "#fbfaf7" } as const;

/** Minimum contrast for a hovered logo to stay visible (WCAG non-text contrast). */
const MIN = 3;

function luminance(hex: string): number {
  const n = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = Number.parseInt(n.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Per-theme brand colour for a logo's hover state (`--brand-dark` / `--brand-light`), set only
 * where that colour stays visible on the theme's panel; elsewhere the logo keeps its own colour.
 */
export function brandStyle(hex: string): CSSProperties {
  const c = `#${hex}`;
  const style: Record<string, string> = {};
  if (contrastRatio(c, PANEL.dark) >= MIN) style["--brand-dark"] = c;
  if (contrastRatio(c, PANEL.light) >= MIN) style["--brand-light"] = c;
  return style as CSSProperties;
}
