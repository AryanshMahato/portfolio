import type { HostConfig } from "./config";
import {
  lineHeight,
  type ResolvedFont,
  resolveFont,
  textWidth,
  wrapText,
} from "./measure";
import { cssColor, cssDash } from "./packets";
import type { Diagnostic, Model, NodeDef, Shape } from "./types";

export const BUILT_IN_STYLES = ["default", "accent", "muted", "external"];
const URL_SCHEMES = ["http", "https", "data"];

export interface SizedNode {
  w: number;
  h: number;
  lines: string[];
  font: ResolvedFont;
  lineHeight: number;
  /** Box-relative image square, when the node has an image. */
  imageBox?: { x: number; y: number; s: number };
  /** Box-relative centre of the label block. */
  textBox: { cx: number; cy: number };
}

/** Sizes a node from its shape, explicit dimensions, label, image and font, all times `scale`. */
export function sizeNode(
  n: NodeDef,
  m: Model,
  config: HostConfig,
  variant: "wide" | "phone",
): SizedNode {
  const k = m.settings.scale;
  const base = resolveFont(n.font, m.settings.nodeFont, config, 13, 500);
  const font = { ...base, size: base.size * k };
  const lh = lineHeight(font);
  // Phones are narrow but tall: smaller boxes whose labels wrap onto more lines.
  const pad = (variant === "phone" ? 8 : 12) * k;
  const img = n.image;
  const imgS = img && img.place !== "background" ? (img.size ?? 18) * k : 0;
  const side =
    img && (img.place === "left" || img.place === "right") ? imgS + 8 * k : 0;
  const vert =
    img && (img.place === "top" || img.place === "bottom") ? imgS + 6 * k : 0;
  const cap = n.shape === "cylinder" ? (n.cap ?? 10) * k : 0;

  let w = 0;
  let h = 0;
  if (n.shape === "circle") w = h = 2 * (n.r ?? 40) * k;
  else if (n.shape === "square") w = h = (n.size ?? 72) * k;
  else {
    w = (n.w ?? 0) * k;
    h = (n.h ?? 0) * k;
  }
  const autoCap = (variant === "phone" ? 92 : 148) * k;
  let maxText = (w || autoCap) - 2 * pad - side;
  if (n.shape === "circle" || n.shape === "triangle")
    maxText = Math.min(maxText, 10 * font.advance * font.size);
  const lines = wrapText(
    n.label,
    Math.max(maxText, font.size * font.advance * 6),
    font,
  );
  const textW = Math.max(...lines.map((l) => textWidth(l, font)));
  const textH = lines.length * lh;
  if (!w)
    w = Math.max((variant === "phone" ? 60 : 100) * k, textW + 2 * pad + side);
  if (!h) {
    h = Math.max(44 * k, textH + 22 * k + vert);
    if (n.shape === "triangle") h = Math.max(h, 0.8 * w);
    if (n.shape === "cylinder") h += cap;
  }

  let cx = w / 2;
  let cy = h / 2 + cap / 2;
  let imageBox: SizedNode["imageBox"];
  if (img) {
    if (img.place === "background") {
      const s = 0.7 * Math.min(w, h);
      imageBox = { x: (w - s) / 2, y: (h - s) / 2 + cap / 2, s };
    } else if (img.place === "left" || img.place === "right") {
      const gap = 8 * k;
      const left = (w - (imgS + gap + textW)) / 2;
      if (img.place === "left") {
        imageBox = { x: left, y: cy - imgS / 2, s: imgS };
        cx = left + imgS + gap + textW / 2;
      } else {
        imageBox = { x: left + textW + gap, y: cy - imgS / 2, s: imgS };
        cx = left + textW / 2;
      }
    } else {
      const gap = 6 * k;
      const top = (h - (imgS + gap + textH)) / 2 + cap / 2;
      if (img.place === "top") {
        imageBox = { x: (w - imgS) / 2, y: top, s: imgS };
        cy = top + imgS + gap + textH / 2;
      } else {
        imageBox = { x: (w - imgS) / 2, y: top + textH + gap, s: imgS };
        cy = top + textH / 2;
      }
    }
  }
  if (n.shape === "triangle") cy = h * 0.66;
  return { w, h, lines, font, lineHeight: lh, imageBox, textBox: { cx, cy } };
}

/** Problems a parser cannot see because they depend on the host: fonts, image sources, styles. */
export function validateConfigRefs(m: Model, config: HostConfig): Diagnostic[] {
  const out: Diagnostic[] = [];
  const err = (line: number, message: string) =>
    out.push({ line, column: 1, message, severity: "error" });
  const font = (line: number, name?: string) => {
    if (name && !config.fonts[name])
      err(
        line,
        `unknown font "${name}" (available: ${Object.keys(config.fonts).join(", ")})`,
      );
  };
  const s = m.settings;
  for (const f of [s.nodeFont, s.labelFont, s.groupFont, s.noteFont])
    font(s.line ?? 1, f.font);
  const styles = new Set([...BUILT_IN_STYLES, ...m.styles.map((x) => x.name)]);
  for (const n of m.nodes) {
    font(n.line, n.font.font);
    if (n.style && !styles.has(n.style))
      err(n.line, `unknown style "${n.style}"`);
    const ref = n.image?.ref;
    const prefix = ref?.match(/^([a-z][\w-]*):/)?.[1];
    if (ref && prefix && !URL_SCHEMES.includes(prefix)) {
      const resolve = config.images?.[prefix];
      if (!resolve) err(n.line, `unknown image source "${prefix}"`);
      else if (!resolve(ref.slice(prefix.length + 1)))
        err(n.line, `unknown image "${ref}"`);
    }
  }
  for (const e of m.edges) {
    font(e.line, e.font.font);
    if (e.color && !cssColor(e.color)) err(e.line, `bad colour "${e.color}"`);
  }
  for (const st of m.styles) {
    for (const c of [st.stroke, st.fill])
      if (c && !cssColor(c)) err(st.line, `bad colour "${c}"`);
    if (st.dash && !cssDash(st.dash)) err(st.line, `bad dash "${st.dash}"`);
  }
  return out;
}

type Box = {
  x: number;
  y: number;
  w: number;
  h: number;
  shape: Shape;
  cap?: number;
};
type Pt = { x: number; y: number };

function trianglePoints(
  b: Box,
  point: "up" | "down" | "left" | "right" = "up",
): Pt[] {
  const { x, y, w, h } = b;
  if (point === "down")
    return [
      { x, y },
      { x: x + w, y },
      { x: x + w / 2, y: y + h },
    ];
  if (point === "left")
    return [
      { x: x + w, y },
      { x: x + w, y: y + h },
      { x, y: y + h / 2 },
    ];
  if (point === "right")
    return [
      { x, y },
      { x, y: y + h },
      { x: x + w, y: y + h / 2 },
    ];
  return [
    { x: x + w / 2, y },
    { x: x + w, y: y + h },
    { x, y: y + h },
  ];
}

/**
 * Moves an edge end from the bounding box onto the real outline (circle, triangle, cylinder caps),
 * sliding it along its final orthogonal segment.
 */
export function clipToOutline(
  points: Pt[],
  node: Box & { point?: "up" | "down" | "left" | "right" },
  atStart: boolean,
): void {
  if (points.length < 2) return;
  const p = atStart ? points[0] : points[points.length - 1];
  const q = atStart ? points[1] : points[points.length - 2];
  const horizontal = Math.abs(p.y - q.y) < 0.5;
  const cx = node.x + node.w / 2;
  const cy = node.y + node.h / 2;
  if (node.shape === "circle") {
    const r = node.w / 2;
    if (horizontal) {
      const dy = Math.min(Math.abs(p.y - cy), r * 0.95);
      const dx = Math.sqrt(r * r - dy * dy);
      p.x = q.x < cx ? cx - dx : cx + dx;
    } else {
      const dx = Math.min(Math.abs(p.x - cx), r * 0.95);
      const dy = Math.sqrt(r * r - dx * dx);
      p.y = q.y < cy ? cy - dy : cy + dy;
    }
  } else if (node.shape === "triangle") {
    // Intersect the end's axis line with the triangle's sides; keep the hit nearest the source.
    const poly = trianglePoints(node, node.point);
    const hits: number[] = [];
    for (let i = 0; i < 3; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % 3];
      if (horizontal) {
        if ((p.y - a.y) * (p.y - b.y) > 0 || a.y === b.y) continue;
        hits.push(a.x + ((p.y - a.y) / (b.y - a.y)) * (b.x - a.x));
      } else {
        if ((p.x - a.x) * (p.x - b.x) > 0 || a.x === b.x) continue;
        hits.push(a.y + ((p.x - a.x) / (b.x - a.x)) * (b.y - a.y));
      }
    }
    if (!hits.length) return;
    const from = horizontal ? q.x : q.y;
    const best = hits.reduce((m, v) =>
      Math.abs(v - from) < Math.abs(m - from) ? v : m,
    );
    if (horizontal) p.x = best;
    else p.y = best;
  } else if (node.shape === "cylinder" && !horizontal) {
    const ry = (node.cap ?? 10) / 2;
    const rx = node.w / 2;
    const t = Math.min(1, Math.abs(p.x - cx) / rx);
    const bulge = ry * Math.sqrt(1 - t * t);
    if (q.y < cy) p.y = node.y + ry - bulge;
    else p.y = node.y + node.h - ry + bulge;
  }
}
