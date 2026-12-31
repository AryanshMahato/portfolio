/** A font family the host has loaded. `advance` is the average glyph width divided by the font size. */
export interface FontDef {
  family: string;
  advance: number;
}

/** An image drawn inline as a nested <svg>. */
export interface InlineImage {
  viewBox: string;
  body: string;
}

/** Everything a host site tells the engine: fonts, image sources, widths and the preview theme. */
export interface HostConfig {
  fonts: Record<string, FontDef>;
  defaultFont: string;
  /** Resolvers for `prefix:name` image refs, e.g. `logo:aws`. */
  images?: Record<string, (name: string) => InlineImage | undefined>;
  /** Narrowest container width (px) a diagram is ever rendered in. */
  narrowest: number;
  /** Smallest container width (px) for the wide layout. Default 720. */
  switchMin?: number;
  /** Smallest rendered label size (px). Default 11. */
  minLabelPx?: number;
  /** Largest rendered label size (px) before the diagram stops growing. Default 16. */
  maxLabelPx?: number;
  /** Preview only: CSS mapping the `--dg-*` variables for light and dark themes. */
  themeCss?: string;
}

export function defineConfig(c: HostConfig): HostConfig {
  return c;
}

export const DEFAULT_CONFIG: HostConfig = {
  fonts: { mono: { family: "ui-monospace, monospace", advance: 0.6 } },
  defaultFont: "mono",
  narrowest: 320,
};

export const minLabelPx = (c: HostConfig) => c.minLabelPx ?? 11;
export const maxLabelPx = (c: HostConfig) => c.maxLabelPx ?? 16;
export const switchMin = (c: HostConfig) => c.switchMin ?? 720;
