import type { LaidEdge } from "./layout";

const COLORS: Record<string, string> = {
  accent: "var(--dg-accent)",
  accent2: "var(--dg-accent-2)",
  fg: "var(--dg-fg)",
  muted: "var(--dg-muted)",
};

/** A colour as CSS: a theme name, hex, a named colour or a colour function; null if unsafe. */
export function cssColor(v: string): string | null {
  if (COLORS[v]) return COLORS[v];
  return /^(#[0-9a-fA-F]{3,8}|[a-zA-Z]+|(rgba?|hsla?|oklch|oklab|color-mix|var)\([\w\s.,%#()-]*\))$/.test(
    v,
  )
    ? v
    : null;
}

/** A dash pattern as CSS (numbers separated by spaces or commas); null if unsafe. */
export const cssDash = (v: string): string | null =>
  /^[\d.]+([\s,]+[\d.]+)*$/.test(v.trim()) ? v.trim() : null;

export const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

/**
 * SMIL packets along one edge lane, running without JavaScript. Begins are negative so no dot
 * waits at the path's origin; a return lane starts half a period later.
 */
export function packetMarkup(
  e: LaidEdge,
  pathId: string,
  scale: number,
): string {
  const def = e.def;
  if (def.kind === "undirected" || def.flow === "none") return "";
  const color = esc(cssColor(def.color ?? "accent") ?? "var(--dg-accent)");
  const dur =
    def.speed ?? (def.flow === "stream" ? 2.4 : def.flow === "event" ? 3 : 2.2);
  const base = (e.index % 5) * 0.37 + (e.lane === "return" ? dur / 2 : 0);
  const dot = (r: number, begin: number, extra = "") =>
    `<circle class="dg-packet" data-from="${esc(e.from)}" data-to="${esc(e.to)}" r="${r * scale}" fill="${color}"><animateMotion dur="${dur}s" begin="${(-begin).toFixed(2)}s" repeatCount="indefinite"${extra}><mpath href="#${pathId}"/></animateMotion></circle>`;
  if (def.flow === "stream") {
    const n = Math.max(1, Math.round(def.count ?? 4));
    return Array.from({ length: n }, (_, i) =>
      dot(2.6, base + (i * dur) / n),
    ).join("");
  }
  if (def.flow === "event")
    return dot(
      4,
      base,
      ' keyPoints="0;1;1" keyTimes="0;0.45;1" calcMode="linear"',
    );
  // A request on one lane: the reply rides the same path back, half a period later.
  if (!e.lane)
    return (
      dot(3.2, base) +
      dot(
        3.2,
        base + dur / 2,
        ' keyPoints="1;0" keyTimes="0;1" calcMode="linear"',
      )
    );
  return dot(3.2, base);
}
