import { type HostConfig, maxLabelPx, minLabelPx, switchMin } from "./config";
import { groupFont, labelFont } from "./labels";
import type { Laid } from "./layout";
import type { Model } from "./types";

/** The drawing's extents, padded, in layout units. */
export function viewBoxOf(
  m: Model,
  laid: Laid,
): { x: number; y: number; w: number; h: number } {
  const pad = 14 * m.settings.scale;
  const xs: number[] = [0, laid.width];
  const ys: number[] = [0, laid.height];
  for (const b of [
    ...laid.nodes,
    ...laid.groups,
    ...laid.edges.flatMap((e) => (e.label ? [e.label] : [])),
  ]) {
    xs.push(b.x, b.x + b.w);
    ys.push(b.y, b.y + b.h);
  }
  for (const e of laid.edges)
    for (const p of e.points) {
      xs.push(p.x);
      ys.push(p.y);
    }
  const x = Math.min(...xs) - pad;
  const y = Math.min(...ys) - pad;
  return { x, y, w: Math.max(...xs) + pad - x, h: Math.max(...ys) + pad - y };
}

/** Smallest font size drawn in this layout (node, group and visible edge labels), in layout units. */
export function smallestFont(
  m: Model,
  laid: Laid,
  config?: HostConfig,
): number {
  const sizes = laid.nodes.map((n) => n.font.size);
  if (config) {
    if (laid.groups.length) sizes.push(groupFont(m, config).size);
    for (const e of laid.edges)
      if (e.label) sizes.push(labelFont(e.def, m, config).size);
  } else {
    if (laid.groups.length)
      sizes.push((m.settings.groupFont.size ?? 12) * m.settings.scale);
    for (const e of laid.edges)
      if (e.label)
        sizes.push(
          (e.def.font.size ?? m.settings.labelFont.size ?? 12) *
            m.settings.scale,
        );
  }
  return Math.min(...sizes);
}

/** The width (px) the SVG stops growing at. */
export function maxRenderWidth(
  m: Model,
  laid: Laid,
  config: HostConfig,
): number {
  const w = m.settings.width;
  if (w === "full") return Number.POSITIVE_INFINITY;
  if (typeof w === "number") return w;
  return (
    (viewBoxOf(m, laid).w * maxLabelPx(config)) / smallestFont(m, laid, config)
  );
}

/** Smallest rendered label size (px) when the diagram sits in a container `containerPx` wide. */
export function renderedLabelPx(
  m: Model,
  laid: Laid,
  containerPx: number,
  config: HostConfig,
): number {
  const view = viewBoxOf(m, laid).w;
  const width = Math.min(containerPx, maxRenderWidth(m, laid, config));
  return (smallestFont(m, laid, config) * width) / view;
}

/** Container width (px) from which the wide layout shows: never below the label floor. */
export function switchWidth(m: Model, wide: Laid, config: HostConfig): number {
  const view = viewBoxOf(m, wide).w;
  return Math.max(
    switchMin(config),
    Math.ceil((view * minLabelPx(config)) / smallestFont(m, wide, config)),
  );
}
