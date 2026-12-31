import type { HostConfig } from "./config";
import type { Laid, LaidEdge, Reserved } from "./layout";
import {
  lineHeight,
  type ResolvedFont,
  resolveFont,
  textWidth,
  wrapText,
} from "./measure";
import type { EdgeDef, Model } from "./types";

type Box = { x: number; y: number; w: number; h: number };
const overlap = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

export function labelFont(
  def: EdgeDef,
  m: Model,
  config: HostConfig,
): ResolvedFont {
  const f = resolveFont(def.font, m.settings.labelFont, config, 12);
  return { ...f, size: f.size * m.settings.scale };
}

export function groupFont(m: Model, config: HostConfig): ResolvedFont {
  const f = resolveFont({}, m.settings.groupFont, config, 12);
  return { ...f, size: f.size * m.settings.scale };
}

/** A label wrapped to about 12 characters a line, sized for ELK to reserve room for it. */
export function reserveFor(
  def: EdgeDef,
  m: Model,
  config: HostConfig,
): { w: number; h: number; lines: string[] } {
  const f = labelFont(def, m, config);
  const k = m.settings.scale;
  const lines = wrapText(def.label ?? "", 12 * f.advance * f.size, f);
  return {
    w: Math.max(...lines.map((l) => textWidth(l, f))) + 10 * k,
    h: lines.length * lineHeight(f) + 5 * k,
    lines,
  };
}

const len = (pts: { x: number; y: number }[]) =>
  pts
    .slice(1)
    .reduce((s, p, i) => s + Math.hypot(p.x - pts[i].x, p.y - pts[i].y), 0);

/**
 * Places every labelled edge's label on its own route: tries spots along each segment, wrapping
 * the label to the segment's free length, and keeps the spot that overlaps no node, group label
 * or placed label. Returns the edge indices whose best spot still overlaps something.
 */
export function placeLabels(
  laid: Laid,
  m: Model,
  config: HostConfig,
): number[] {
  const k = m.settings.scale;
  const gf = groupFont(m, config);
  const solid: Box[] = [
    ...laid.nodes.map((n) => ({
      x: n.x - 2 * k,
      y: n.y - 2 * k,
      w: n.w + 4 * k,
      h: n.h + 4 * k,
    })),
    ...laid.groups.map((g) => ({
      x: g.x + 8 * k,
      y: g.y + 4 * k,
      w: textWidth(g.label, gf) + 8 * k,
      h: gf.size + 8 * k,
    })),
  ];
  const placed: Box[] = laid.edges.flatMap((e) => (e.label ? [e.label] : []));
  const failed: number[] = [];
  // With labels: always every label shows at once, so labels must not overlap each other either.
  // In hover mode only one node's (or one step's) labels are lit together: covering a node is
  // what fails, and ELK's room-making pass stays rare (it widens the whole layout).
  const strict = m.settings.labels === "always";
  const todo = laid.edges
    .filter(
      (e): e is LaidEdge & { def: EdgeDef } =>
        !!e.def.label && !e.label && e.lane !== "return",
    )
    .sort((a, b) => len(a.points) - len(b.points));
  for (const e of todo) {
    const f = labelFont(e.def, m, config);
    const lh = lineHeight(f);
    let best:
      | { box: Box; lines: string[]; score: number; hit: number }
      | undefined;
    for (let s = 1; s < e.points.length; s++) {
      const a = e.points[s - 1];
      const b = e.points[s];
      const horizontal = Math.abs(a.y - b.y) < 0.5;
      const segment = Math.hypot(b.x - a.x, b.y - a.y);
      const maxWidth = horizontal
        ? Math.max(6 * f.advance * f.size, segment - 6 * k)
        : 16 * f.advance * f.size;
      const lines = wrapText(e.def.label ?? "", maxWidth, f, 4);
      const w = Math.max(...lines.map((l) => textWidth(l, f))) + 10 * k;
      const h = lines.length * lh + 5 * k;
      for (const t of [0.5, 0.35, 0.65, 0.2, 0.8]) {
        const cx = a.x + (b.x - a.x) * t;
        const cy = a.y + (b.y - a.y) * t;
        const box = { x: cx - w / 2, y: cy - h / 2, w, h };
        let hit = 0;
        for (const o of solid) hit += overlap(box, o);
        let crowd = 0;
        for (const o of placed) crowd += overlap(box, o);
        const score =
          hit * 10 +
          crowd * 4 +
          (lines.length - 1) * 40 +
          Math.abs(t - 0.5) * 30;
        if (!best || score < best.score)
          best = { box, lines, score, hit: strict ? hit + crowd : hit };
      }
    }
    if (!best) continue;
    if (best.hit > 12) failed.push(e.index);
    placed.push(best.box);
    e.label = { ...best.box, lines: best.lines };
  }
  return failed;
}

/** Edge indices whose placed label still covers a node (as placeLabels counts a failure). */
export function coveredLabels(laid: Laid, m: Model): number[] {
  const k = m.settings.scale;
  return laid.edges
    .filter(
      (e) =>
        e.label &&
        laid.nodes.some(
          (n) =>
            overlap(e.label as Box, {
              x: n.x - 2 * k,
              y: n.y - 2 * k,
              w: n.w + 4 * k,
              h: n.h + 4 * k,
            }) > 12,
        ),
    )
    .map((e) => e.index);
}

/** Reservations for a second layout pass, one per failed edge. */
export function reservations(
  failed: number[],
  m: Model,
  config: HostConfig,
): Reserved {
  return new Map(failed.map((i) => [i, reserveFor(m.edges[i], m, config)]));
}
