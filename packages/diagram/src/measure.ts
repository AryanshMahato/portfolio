import type { HostConfig } from "./config";
import type { FontSpec } from "./types";

export interface ResolvedFont {
  /** Key in the host's font table. */
  name: string;
  family: string;
  advance: number;
  size: number;
  weight: number;
  style: "normal" | "italic";
}

/** Resolves a font: the element's own spec, then the diagram default, then the host default. */
export function resolveFont(
  spec: FontSpec,
  fallback: FontSpec,
  config: HostConfig,
  defaultSize: number,
  defaultWeight = 400,
): ResolvedFont {
  const wanted = spec.font ?? fallback.font ?? config.defaultFont;
  const name = config.fonts[wanted] ? wanted : config.defaultFont;
  const def = config.fonts[name] ?? { family: "monospace", advance: 0.6 };
  return {
    name,
    family: def.family,
    advance: def.advance,
    size: spec.size ?? fallback.size ?? defaultSize,
    weight: spec.weight ?? fallback.weight ?? defaultWeight,
    style: spec.style ?? fallback.style ?? "normal",
  };
}

export function textWidth(text: string, f: ResolvedFont): number {
  return text.length * f.advance * f.size;
}

export function lineHeight(f: ResolvedFont): number {
  return Math.round(f.size * 1.2 * 10) / 10;
}

/** Greedy word wrap to `maxWidth`; words never split, extra lines fold into the last one. */
export function wrapText(
  text: string,
  maxWidth: number,
  f: ResolvedFont,
  maxLines = 3,
): string[] {
  const lines: string[] = [];
  let cur = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = cur ? `${cur} ${word}` : word;
    if (cur && textWidth(next, f) > maxWidth) {
      lines.push(cur);
      cur = word;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines)
    return [
      ...lines.slice(0, maxLines - 1),
      lines.slice(maxLines - 1).join(" "),
    ];
  return lines;
}
