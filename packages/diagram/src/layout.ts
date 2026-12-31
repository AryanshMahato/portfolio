import ELK from "elkjs/lib/elk.bundled.js";
import { type HostConfig, minLabelPx } from "./config";
import { renderedLabelPx } from "./floor";
import { coveredLabels, labelFont, placeLabels, reservations } from "./labels";
import { clipToOutline, type SizedNode, sizeNode } from "./shapes";
import type { Diagnostic, Direction, EdgeDef, Model, NodeDef } from "./types";

export interface Pt {
  x: number;
  y: number;
}
/** A placed node: its definition, with the sized box (w, h, resolved font) replacing the raw values. */
export interface LaidNode extends Omit<NodeDef, "font" | "w" | "h">, SizedNode {
  x: number;
  y: number;
}
export interface LaidEdge {
  index: number;
  def: EdgeDef;
  from: string;
  to: string;
  points: Pt[];
  lane?: "forward" | "return";
  label?: { x: number; y: number; w: number; h: number; lines: string[] };
}
export interface LaidGroup {
  id: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  depth: number;
}
export interface Laid {
  variant: "wide" | "phone";
  width: number;
  height: number;
  nodes: LaidNode[];
  edges: LaidEdge[];
  groups: LaidGroup[];
  diagnostics: Diagnostic[];
}

/** ELK labels to reserve room for, by edge index (filled by label placement's second pass). */
export type Reserved = Map<number, { w: number; h: number; lines: string[] }>;

interface ElkNode {
  id: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  children?: ElkNode[];
  edges?: ElkEdge[];
  layoutOptions?: Record<string, string>;
}
interface ElkEdge {
  id: string;
  layoutOptions?: Record<string, string>;
  sources: string[];
  targets: string[];
  container?: string;
  labels?: {
    id: string;
    text: string;
    width: number;
    height: number;
    x?: number;
    y?: number;
  }[];
  sections?: { startPoint: Pt; endPoint: Pt; bendPoints?: Pt[] }[];
}

let elkInstance: InstanceType<typeof ELK> | undefined;
/**
 * One ELK, made on first use. Where a global `self` exists (Bun), ELK's bundled worker code also
 * registers `self.onmessage` as if it ran in a web worker, which keeps the process alive; that
 * handler is put back, since this ELK talks to its in-process worker directly.
 */
function elk(): InstanceType<typeof ELK> {
  if (!elkInstance) {
    const g = globalThis as { onmessage?: unknown };
    const before = g.onmessage;
    elkInstance = new ELK();
    if (typeof document === "undefined" && g.onmessage !== before)
      g.onmessage = before ?? null;
  }
  return elkInstance;
}
const ELK_DIRECTION: Record<Direction, string> = {
  right: "RIGHT",
  down: "DOWN",
  left: "LEFT",
  up: "UP",
};

/**
 * Makes a route strictly orthogonal: ELK can leave sub-pixel jogs (199.7 then 200), which the
 * offset maths would read as corners. Near-axis segments snap to the axis; repeated and
 * collinear points are dropped.
 */
export function straighten(pts: Pt[]): Pt[] {
  const out: Pt[] = [{ ...pts[0] }];
  for (let i = 1; i < pts.length; i++) {
    const prev = out[out.length - 1];
    const p = { ...pts[i] };
    if (Math.abs(p.y - prev.y) < 1.5 && Math.abs(p.x - prev.x) >= 1.5)
      p.y = prev.y;
    else if (Math.abs(p.x - prev.x) < 1.5 && Math.abs(p.y - prev.y) >= 1.5)
      p.x = prev.x;
    if (Math.abs(p.x - prev.x) < 0.01 && Math.abs(p.y - prev.y) < 0.01)
      continue;
    out.push(p);
  }
  // Drop the middle of any three collinear points.
  for (let i = out.length - 2; i > 0; i--) {
    const a = out[i - 1];
    const b = out[i];
    const c = out[i + 1];
    if ((a.x === b.x && b.x === c.x) || (a.y === b.y && b.y === c.y))
      out.splice(i, 1);
  }
  return out;
}

/** Offsets an orthogonal polyline sideways by d (positive is to the right of travel). */
export function offsetPolyline(pts: Pt[], d: number): Pt[] {
  const normal = (a: Pt, b: Pt) => {
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { x: (-(b.y - a.y) / len) * d, y: ((b.x - a.x) / len) * d };
  };
  return pts.map((p, i) => {
    const a = i > 0 ? normal(pts[i - 1], p) : null;
    const b = i < pts.length - 1 ? normal(p, pts[i + 1]) : null;
    if (a && b) {
      const straight = Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6;
      return straight
        ? { x: p.x + a.x, y: p.y + a.y }
        : { x: p.x + a.x + b.x, y: p.y + a.y + b.y };
    }
    const n = a ?? b ?? { x: 0, y: 0 };
    return { x: p.x + n.x, y: p.y + n.y };
  });
}

/** Lays a model out with ELK: `wide` uses `direction`, `phone` uses `phone` and stacks narrower. */
export async function layout(
  m: Model,
  config: HostConfig,
  variant: "wide" | "phone",
  reserved: Reserved = new Map(),
  rowLimit?: number,
  widened = false,
): Promise<Laid> {
  const s = m.settings;
  const k = s.scale;
  const sized = new Map(
    m.nodes.map((n) => [n.id, sizeNode(n, m, config, variant)]),
  );
  const groupIds = new Set(m.groups.map((g) => g.id));
  const parent = new Map<string, string>();
  for (const g of m.groups)
    for (const id of g.members) if (!parent.has(id)) parent.set(id, g.id);
  const pins = new Map(m.pins.map((p) => [p.id, p]));

  const side = variant === "phone" ? 10 : 16;
  // ELK reads spacing per compound node and does not inherit it, so the root and every group
  // get the diagram's spacing (a group's own gap/layerGap override it).
  // Phones trade spacing for width: the label floor is set by the narrowest screen.
  const spacing: Record<string, string> = {
    "elk.direction": ELK_DIRECTION[variant === "phone" ? s.phone : s.direction],
    "elk.spacing.nodeNode": String(
      (variant === "phone" ? Math.min(s.gap, 20) : s.gap) * k,
    ),
    "elk.layered.spacing.nodeNodeBetweenLayers": String(s.layerGap * k),
    "elk.spacing.edgeNode": String((variant === "phone" ? 10 : 18) * k),
    "elk.spacing.edgeEdge": String((variant === "phone" ? 8 : 12) * k),
    "elk.layered.spacing.edgeNodeBetweenLayers": String(20 * k),
    "elk.layered.spacing.edgeEdgeBetweenLayers": String(12 * k),
    "elk.spacing.edgeLabel": String(3 * k),
    "elk.edgeLabels.inline": "true",
  };
  // Phones that miss the label floor retry with at most `rowLimit` nodes a layer. ELK reads
  // layering options per compound node, so the cap goes on the root and on every group.
  const rowCap: Record<string, string> =
    rowLimit && !pins.size
      ? {
          "elk.layered.layering.strategy": "COFFMAN_GRAHAM",
          "elk.layered.layering.coffmanGraham.layerBound": String(rowLimit),
        }
      : {};
  // Container-relative positions for the pinned second pass (ELK's interactive layering).
  let hints: Map<string, Pt> | undefined;
  const hint = (id: string) => {
    const p = hints?.get(id);
    return p
      ? {
          x: p.x,
          y: p.y,
          layoutOptions: { "elk.position": `(${p.x}, ${p.y})` },
        }
      : {};
  };
  const build = (container: string | undefined): ElkNode[] => [
    ...m.nodes
      .filter((n) => parent.get(n.id) === container)
      .map((n) => {
        const z = sized.get(n.id) as SizedNode;
        return { id: n.id, width: z.w, height: z.h, ...hint(n.id) };
      }),
    ...m.groups
      .filter((g) => parent.get(g.id) === container)
      .map((g) => ({
        id: g.id,
        ...hint(g.id),
        layoutOptions: {
          ...spacing,
          ...hint(g.id).layoutOptions,
          ...rowCap,
          "elk.padding": `[top=${30 * k},left=${side * k},bottom=${16 * k},right=${side * k}]`,
          ...(g.gap !== undefined
            ? { "elk.spacing.nodeNode": String(g.gap * k) }
            : {}),
          ...(g.layerGap !== undefined
            ? {
                "elk.layered.spacing.nodeNodeBetweenLayers": String(
                  g.layerGap * k,
                ),
              }
            : {}),
        },
        children: build(g.id),
      })),
  ];

  const dir = variant === "phone" ? s.phone : s.direction;
  const makeGraph = (): ElkNode => ({
    id: "root",
    layoutOptions: {
      "elk.algorithm": "layered",
      "elk.edgeRouting": "ORTHOGONAL",
      "elk.hierarchyHandling": "INCLUDE_CHILDREN",
      ...spacing,
      "elk.layered.nodePlacement.strategy": "NETWORK_SIMPLEX",
      "elk.layered.crossingMinimization.semiInteractive": "true",
      "elk.randomSeed": "1",
      ...(variant === "phone" ? { "elk.aspectRatio": "0.6" } : {}),
      ...rowCap,
      ...(hints
        ? {
            "elk.layered.layering.strategy": "INTERACTIVE",
            "elk.layered.crossingMinimization.semiInteractive": "true",
          }
        : {}),
    },
    children: build(undefined),
    edges: m.edges.map((e, i) => {
      const r = reserved.get(i);
      return {
        id: `e${i}`,
        sources: [e.from],
        targets: [e.to],
        labels: r
          ? [{ id: `l${i}`, text: e.label ?? "", width: r.w, height: r.h }]
          : [],
      };
    }),
  });
  let out = (await elk().layout(makeGraph() as never)) as unknown as ElkNode;
  if (pins.size) {
    hints = pinHints(out, m, dir);
    out = (await elk().layout(makeGraph() as never)) as unknown as ElkNode;
  }

  const abs = new Map<string, Pt>([["root", { x: 0, y: 0 }]]);
  const nodes: LaidNode[] = [];
  const groups: LaidGroup[] = [];
  const walk = (n: ElkNode, ox: number, oy: number, depth: number) => {
    for (const c of n.children ?? []) {
      const x = ox + (c.x ?? 0);
      const y = oy + (c.y ?? 0);
      abs.set(c.id, { x, y });
      if (groupIds.has(c.id)) {
        const g = m.groups.find((d) => d.id === c.id);
        groups.push({
          id: c.id,
          label: g?.label ?? c.id,
          x,
          y,
          w: c.width ?? 0,
          h: c.height ?? 0,
          depth,
        });
        walk(c, x, y, depth + 1);
      } else {
        const def = m.nodes.find((d) => d.id === c.id) as NodeDef;
        nodes.push({ ...def, ...(sized.get(c.id) as SizedNode), x, y });
      }
    }
  };
  walk(out, 0, 0, 0);
  const byId = new Map(nodes.map((n) => [n.id, n]));

  // Routes first, so attachment points can be spread across all edges before lanes and clipping.
  const routes: { i: number; raw: Pt[]; label?: LaidEdge["label"] }[] = [];
  for (const oe of out.edges ?? []) {
    const i = Number(oe.id.slice(1));
    const off = abs.get(oe.container ?? "root") ?? { x: 0, y: 0 };
    const sec = oe.sections?.[0];
    if (!sec) continue;
    const raw = straighten(
      [sec.startPoint, ...(sec.bendPoints ?? []), sec.endPoint].map((p) => ({
        x: p.x + off.x,
        y: p.y + off.y,
      })),
    );
    const r = reserved.get(i);
    const ol = oe.labels?.[0];
    const label =
      r && ol?.x !== undefined && ol.y !== undefined
        ? { x: ol.x + off.x, y: ol.y + off.y, w: r.w, h: r.h, lines: r.lines }
        : undefined;
    routes.push({ i, raw, label });
  }
  spreadEnds(routes, m, byId, k);

  const clip = (pts: Pt[], from: string, to: string) => {
    const a = byId.get(from);
    const b = byId.get(to);
    if (a) clipToOutline(pts, a, true);
    if (b) clipToOutline(pts, b, false);
    return pts;
  };
  const edges: LaidEdge[] = [];
  for (const { i, raw, label } of routes) {
    const def = m.edges[i];
    if (def.kind === "twoWay") {
      edges.push({
        index: i,
        def,
        from: def.from,
        to: def.to,
        lane: "forward",
        points: clip(offsetPolyline(raw, -4 * k), def.from, def.to),
        ...(label ? { label } : {}),
      });
      edges.push({
        index: i,
        def,
        from: def.to,
        to: def.from,
        lane: "return",
        points: clip(offsetPolyline(raw, 4 * k).reverse(), def.to, def.from),
      });
    } else
      edges.push({
        index: i,
        def,
        from: def.from,
        to: def.to,
        points: clip(raw, def.from, def.to),
        ...(label ? { label } : {}),
      });
  }

  const laid: Laid = {
    variant,
    width: out.width ?? 0,
    height: out.height ?? 0,
    nodes,
    edges,
    groups,
    diagnostics: [],
  };
  laid.diagnostics = pinWarnings(m, laid);
  // Phones: when the free layout is too wide for the label floor, cap the nodes per layer
  // (3, then 2) and keep whichever layout renders labels largest.
  if (variant === "phone" && !rowLimit && !pins.size) {
    const px = (l: Laid) => renderedLabelPx(m, l, config.narrowest, config);
    let best = laid;
    for (const limit of [3, 2]) {
      if (px(best) >= minLabelPx(config)) break;
      const next = await layout(m, config, variant, reserved, limit);
      if (px(next) > px(best)) best = next;
    }
    return best;
  }
  if (variant === "wide" && s.labels !== "none") {
    const failed = placeLabels(laid, m, config);
    if (reserved.size) {
      // The last resort ran: say so if a label still covers a node.
      const edgeLines = new Map(m.edges.map((e, i) => [i, e.line]));
      for (const i of new Set(coveredLabels(laid, m)))
        laid.diagnostics.push({
          line: edgeLines.get(i) ?? 1,
          column: 1,
          severity: "warning",
          message: `the label "${m.edges[i].label}" still covers a node: shorten it, raise layerGap or use labels: hover`,
        });
      return laid;
    }
    if (!failed.length) return laid;
    // First retry: widen the gap between layers to fit the longest word of any failing label
    // (cheap and uniform). Last resort: ELK makes room for the labels still failing.
    if (!widened) {
      const need = Math.max(
        ...failed.map((i) => {
          const f = labelFont(m.edges[i], m, config);
          const word = Math.max(
            ...(m.edges[i].label ?? "").split(/\s+/).map((w) => w.length),
          );
          return (word * f.advance * f.size) / k + 20;
        }),
      );
      if (need > s.layerGap) {
        const wider = { ...m, settings: { ...s, layerGap: Math.ceil(need) } };
        // Widened, the inner call does its own last-resort reservation pass.
        return layout(wider, config, variant, new Map(), undefined, true);
      }
    }
    return layout(
      m,
      config,
      variant,
      reservations(failed, m, config),
      undefined,
      true,
    );
  }
  return laid;
}

/**
 * Spreads edge ends that ELK packed too tightly on one side of a node: centre lines at least
 * 8 apart, plus 4 for each two-way route (its lanes sit 4 to each side). An end moves along
 * the side and takes its last segment with it; a straight two-point route gets a jog instead.
 */
function spreadEnds(
  routes: { i: number; raw: Pt[] }[],
  m: Model,
  byId: Map<string, { x: number; y: number; w: number; h: number }>,
  k: number,
): void {
  type End = {
    route: Pt[];
    atStart: boolean;
    along: "x" | "y";
    pos: number;
    half: number;
  };
  const sides = new Map<string, End[]>();
  for (const r of routes) {
    const def = m.edges[r.i];
    const half = (def.kind === "twoWay" ? 8 : 4) * k;
    for (const atStart of [true, false]) {
      const id = atStart ? def.from : def.to;
      const n = byId.get(id);
      const p = atStart ? r.raw[0] : r.raw[r.raw.length - 1];
      if (!n || !p) continue;
      const near = (a: number, b: number) => Math.abs(a - b) < 1;
      const side = near(p.x, n.x)
        ? "left"
        : near(p.x, n.x + n.w)
          ? "right"
          : near(p.y, n.y)
            ? "top"
            : near(p.y, n.y + n.h)
              ? "bottom"
              : undefined;
      if (!side) continue;
      const along = side === "left" || side === "right" ? "y" : "x";
      const key = `${id}:${side}`;
      sides.set(key, [
        ...(sides.get(key) ?? []),
        { route: r.raw, atStart, along, pos: p[along], half },
      ]);
    }
  }
  for (const [key, ends] of sides) {
    if (ends.length < 2) continue;
    ends.sort((a, b) => a.pos - b.pos);
    const n = byId.get(key.slice(0, key.lastIndexOf(":")));
    if (!n) continue;
    const want = ends.map((e) => e.pos);
    for (let j = 1; j < ends.length; j++) {
      const gap = ends[j - 1].half + ends[j].half;
      if (want[j] - want[j - 1] < gap) want[j] = want[j - 1] + gap;
    }
    // Re-centre on the original spread and keep every end on the side.
    const shift =
      (ends[0].pos + ends[ends.length - 1].pos) / 2 -
      (want[0] + want[want.length - 1]) / 2;
    const lo = (ends[0].along === "y" ? n.y : n.x) + 6 * k;
    const hi = (ends[0].along === "y" ? n.y + n.h : n.x + n.w) - 6 * k;
    const span = want[want.length - 1] - want[0];
    const start = Math.min(
      Math.max(want[0] + shift, lo),
      Math.max(lo, hi - span),
    );
    ends.forEach((e, j) => {
      const target = start + (want[j] - want[0]);
      const d = target - e.pos;
      if (Math.abs(d) < 0.01) return;
      const pts = e.route;
      const iEnd = e.atStart ? 0 : pts.length - 1;
      const iPrev = e.atStart ? 1 : pts.length - 2;
      if (pts.length > 2) {
        pts[iEnd][e.along] += d;
        pts[iPrev][e.along] += d;
      } else {
        // Straight route: add a jog halfway so only this end moves.
        const a = pts[0];
        const b = pts[1];
        const other = e.along === "x" ? "y" : "x";
        const mid = (a[other] + b[other]) / 2;
        const near = {
          ...pts[iEnd],
          [other]: mid,
          [e.along]: pts[iEnd][e.along] + d,
        } as Pt;
        const far = { ...pts[iEnd], [other]: mid } as Pt;
        far[e.along] = pts[iPrev][e.along];
        pts[iEnd][e.along] += d;
        if (e.atStart) pts.splice(1, 0, near, far);
        else pts.splice(1, 0, far, near);
      }
    });
  }
}

/**
 * Positions for a second, interactive ELK pass: everything where the free pass put it, and each
 * pinned node moved onto its column's layer line and between the neighbours of its row.
 */
function pinHints(out: ElkNode, m: Model, dir: Direction): Map<string, Pt> {
  const horizontal = dir === "right" || dir === "left";
  const sign = dir === "left" || dir === "up" ? -1 : 1;
  const along = (p: Pt) => sign * (horizontal ? p.x : p.y);
  const hints = new Map<string, Pt>();
  const containers: ElkNode[] = [];
  const walk = (n: ElkNode) => {
    containers.push(n);
    for (const c of n.children ?? []) {
      hints.set(c.id, { x: c.x ?? 0, y: c.y ?? 0 });
      walk(c);
    }
  };
  walk(out);
  for (const pin of m.pins) {
    const box = containers.find((c) =>
      c.children?.some((x) => x.id === pin.id),
    );
    if (!box || !hints.has(pin.id)) continue;
    const others = (box.children ?? []).filter((c) => c.id !== pin.id);
    const pos = (id: string) => hints.get(id) as Pt;
    const layers = [
      ...new Set(others.map((c) => Math.round(along(pos(c.id))))),
    ].sort((a, b) => a - b);
    const step = layers.length > 1 ? layers[1] - layers[0] : 150;
    const target =
      pin.col < layers.length
        ? layers[pin.col]
        : (layers[layers.length - 1] ?? 0) +
          step * (pin.col - layers.length + 1);
    const inLayer = others
      .filter((c) => Math.round(along(pos(c.id))) === target)
      .map((c) => (horizontal ? pos(c.id).y : pos(c.id).x))
      .sort((a, b) => a - b);
    const across =
      inLayer.length === 0
        ? 0
        : pin.row === 0
          ? inLayer[0] - 1
          : pin.row >= inLayer.length
            ? inLayer[inLayer.length - 1] + 1
            : (inLayer[pin.row - 1] + inLayer[pin.row]) / 2;
    const a = sign * target + sign;
    hints.set(pin.id, horizontal ? { x: a, y: across } : { x: across, y: a });
  }
  return hints;
}

/** Warns about every pin whose node did not land in the requested column and row. */
export function pinWarnings(m: Model, laid: Laid): Diagnostic[] {
  const dir =
    laid.variant === "phone" ? m.settings.phone : m.settings.direction;
  const along = (b: { x: number; y: number }) =>
    dir === "right" ? b.x : dir === "left" ? -b.x : dir === "down" ? b.y : -b.y;
  const across = (b: { x: number; y: number }) =>
    dir === "right" || dir === "left" ? b.y : b.x;
  const parent = new Map<string, string>();
  for (const g of m.groups)
    for (const id of g.members) if (!parent.has(id)) parent.set(id, g.id);
  const boxes = [...laid.nodes, ...laid.groups];
  const out: Diagnostic[] = [];
  for (const pin of m.pins) {
    const me = laid.nodes.find((n) => n.id === pin.id);
    if (!me) continue;
    const siblings = boxes.filter(
      (b) => parent.get(b.id) === parent.get(pin.id),
    );
    const layers = [...new Set(siblings.map((b) => Math.round(along(b))))].sort(
      (a, b) => a - b,
    );
    const col = layers.indexOf(Math.round(along(me)));
    const sameLayer = siblings
      .filter((b) => Math.round(along(b)) === Math.round(along(me)))
      .sort((a, b) => across(a) - across(b));
    const row = sameLayer.findIndex((b) => b.id === me.id);
    if (col !== pin.col || row !== pin.row)
      out.push({
        line: pin.line,
        column: 1,
        severity: "warning",
        message: `pin "${pin.id}" asked for column ${pin.col}, row ${pin.row} but landed in column ${col}, row ${row} (${laid.variant} layout)`,
      });
  }
  return out;
}
