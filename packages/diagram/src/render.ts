import type { HostConfig } from "./config";
import { maxRenderWidth, smallestFont, viewBoxOf } from "./floor";
import { groupFont, labelFont } from "./labels";
import type { Laid, LaidEdge, LaidNode, Pt } from "./layout";
import type { ResolvedFont } from "./measure";
import { lineHeight, resolveFont } from "./measure";
import { esc, packetMarkup } from "./packets";
import type { Model } from "./types";

const n2 = (v: number) => (Math.round(v * 100) / 100).toString();

export const fontStyle = (f: ResolvedFont) =>
  `font-family:${f.family};font-size:${n2(f.size)}px;font-weight:${f.weight};font-style:${f.style}`;

/** An orthogonal route with rounded corners. */
function routePath(pts: Pt[], r: number): string {
  let d = `M${n2(pts[0].x)} ${n2(pts[0].y)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]];
    const d1 = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const d2 = Math.hypot(c.x - b.x, c.y - b.y) || 1;
    const k = Math.min(r, d1 / 2, d2 / 2);
    const p1 = {
      x: b.x + ((a.x - b.x) / d1) * k,
      y: b.y + ((a.y - b.y) / d1) * k,
    };
    const p2 = {
      x: b.x + ((c.x - b.x) / d2) * k,
      y: b.y + ((c.y - b.y) / d2) * k,
    };
    d += ` L${n2(p1.x)} ${n2(p1.y)} Q${n2(b.x)} ${n2(b.y)} ${n2(p2.x)} ${n2(p2.y)}`;
  }
  const z = pts[pts.length - 1];
  return `${d} L${n2(z.x)} ${n2(z.y)}`;
}

function shapeMarkup(n: LaidNode, k: number): string {
  const { x, y, w, h } = n;
  if (n.shape === "circle")
    return `<circle class="dg-shape" cx="${n2(x + w / 2)}" cy="${n2(y + h / 2)}" r="${n2(w / 2)}"/>`;
  if (n.shape === "triangle") {
    const p = n.point ?? "up";
    const pts =
      p === "down"
        ? [
            [x, y],
            [x + w, y],
            [x + w / 2, y + h],
          ]
        : p === "left"
          ? [
              [x + w, y],
              [x + w, y + h],
              [x, y + h / 2],
            ]
          : p === "right"
            ? [
                [x, y],
                [x, y + h],
                [x + w, y + h / 2],
              ]
            : [
                [x + w / 2, y],
                [x + w, y + h],
                [x, y + h],
              ];
    return `<polygon class="dg-shape" stroke-linejoin="round" points="${pts.map(([a, b]) => `${n2(a)},${n2(b)}`).join(" ")}"/>`;
  }
  if (n.shape === "cylinder") {
    const c = (n.cap ?? 10) * k;
    const rx = n2(w / 2);
    const ry = n2(c / 2);
    return (
      `<path class="dg-shape" d="M${n2(x)} ${n2(y + c / 2)} A${rx} ${ry} 0 0 1 ${n2(x + w)} ${n2(y + c / 2)} L${n2(x + w)} ${n2(y + h - c / 2)} A${rx} ${ry} 0 0 1 ${n2(x)} ${n2(y + h - c / 2)} Z"/>` +
      `<path class="dg-shape-line" d="M${n2(x)} ${n2(y + c / 2)} A${rx} ${ry} 0 0 0 ${n2(x + w)} ${n2(y + c / 2)}"/>`
    );
  }
  return `<rect class="dg-shape" x="${n2(x)}" y="${n2(y)}" width="${n2(w)}" height="${n2(h)}" rx="${n2((n.radius ?? 6) * k)}"/>`;
}

/** The image; a background one is clipped to the node's shape (`clip` is the clipPath id). */
function imageMarkup(n: LaidNode, config: HostConfig, clip?: string): string {
  if (!n.image || !n.imageBox) return "";
  const b = n.imageBox;
  const cls = n.image.place === "background" ? "dg-img dg-img-bg" : "dg-img";
  const box = `x="${n2(n.x + b.x)}" y="${n2(n.y + b.y)}" width="${n2(b.s)}" height="${n2(b.s)}"${clip ? ` clip-path="url(#${clip})"` : ""}`;
  const ref = n.image.ref;
  const prefix = ref.match(/^([a-z][\w-]*):/)?.[1];
  if (prefix && !["http", "https", "data"].includes(prefix)) {
    const img = config.images?.[prefix]?.(ref.slice(prefix.length + 1));
    return img
      ? `<svg class="${cls}" ${box} viewBox="${esc(img.viewBox)}">${img.body}</svg>`
      : "";
  }
  return `<image class="${cls}" ${box} href="${esc(ref)}"/>`;
}

function textMarkup(
  cls: string,
  lines: string[],
  cx: number,
  cy: number,
  f: ResolvedFont,
): string {
  const lh = lineHeight(f);
  const y0 = cy - ((lines.length - 1) * lh) / 2 + f.size * 0.35;
  return `<text class="${cls}" text-anchor="middle" style="${esc(fontStyle(f))}">${lines
    .map(
      (l, i) => `<tspan x="${n2(cx)}" y="${n2(y0 + i * lh)}">${esc(l)}</tspan>`,
    )
    .join("")}</text>`;
}

const pathId = (vid: string, e: LaidEdge) =>
  `${vid}-e${e.index}${e.lane === "return" ? "-r" : ""}`;

/** One layout as a standalone SVG string (the contract the enhancer and hosts rely on). */
export function renderSvg(
  m: Model,
  laid: Laid,
  config: HostConfig,
  id: string,
): string {
  const s = m.settings;
  const k = s.scale;
  const vid = `${id}-${laid.variant}`;
  const vb = viewBoxOf(m, laid);
  const maxW = maxRenderWidth(m, laid, config);
  const out: string[] = [];
  // Hover-note font: only when the diagram sets one, so hosts style notes by default.
  const nf = s.noteFont;
  const noteStyle =
    nf.font || nf.size || nf.weight || nf.style
      ? ` data-dg-note-style="${esc(fontStyle(resolveFont(nf, {}, config, 14)))}"`
      : "";
  out.push(
    `<svg class="dg-svg dg-${laid.variant}" data-dg-variant="${laid.variant}" data-dg-min-font="${n2(smallestFont(m, laid, config))}" data-dg-steps="${s.steps}" data-dg-labels="${s.labels}"${noteStyle} role="img" aria-label="${esc(`${s.title ? `${s.title}: ` : ""}${m.nodes.map((n) => n.label).join(", ")}`)}" viewBox="${n2(vb.x)} ${n2(vb.y)} ${n2(vb.w)} ${n2(vb.h)}" style="max-width:${Number.isFinite(maxW) ? `${n2(maxW)}px` : "none"}">`,
    `<defs><marker id="${vid}-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="dg-arrow" d="M0 0 L10 5 L0 10 z"/></marker></defs>`,
  );
  for (const g of [...laid.groups].sort((a, b) => a.depth - b.depth))
    out.push(
      `<rect class="dg-group" data-group="${esc(g.id)}" x="${n2(g.x)}" y="${n2(g.y)}" width="${n2(g.w)}" height="${n2(g.h)}" rx="${n2(10 * k)}"/>`,
    );
  for (const e of laid.edges) {
    const directed = e.def.kind !== "undirected";
    out.push(
      `<path class="dg-edge${directed ? "" : " dg-undirected"}" id="${pathId(vid, e)}" data-from="${esc(e.from)}" data-to="${esc(e.to)}" d="${routePath(e.points, 7 * k)}"${directed ? ` marker-end="url(#${vid}-arrow)"` : ""}/>`,
    );
  }
  for (const e of laid.edges)
    if (e.label) {
      const f = labelFont(e.def, m, config);
      const { x, y, w, h, lines } = e.label;
      out.push(
        `<g class="dg-elabel" data-from="${esc(e.from)}" data-to="${esc(e.to)}"><rect x="${n2(x)}" y="${n2(y)}" width="${n2(w)}" height="${n2(h)}" rx="${n2(4 * k)}"/>${textMarkup("dg-elabel-text", lines, x + w / 2, y + h / 2, f)}</g>`,
      );
    }
  out.push(
    `<g class="dg-packets">${laid.edges.map((e) => packetMarkup(e, pathId(vid, e), k)).join("")}</g>`,
  );
  for (const n of laid.nodes) {
    const hl = n.highlightOnHover ?? s.highlightOnHover;
    const hover = n.hover
      ? ` data-hover="${esc(n.hover)}" data-hover-at="${n.hoverAt ?? s.hoverAt}" data-hover-anchor="${n.hoverAnchor ?? s.hoverAnchor}"`
      : "";
    out.push(
      `<g class="dg-node dg-style-${esc(n.style ?? "default")}" data-node="${esc(n.id)}" data-label="${esc(n.label)}"${hover}${hl ? " data-highlight" : ""}>`,
      shapeMarkup(n, k),
      n.image?.place === "background"
        ? `<clipPath id="${vid}-clip-${esc(n.id)}">${shapeMarkup(n, k)}</clipPath>${imageMarkup(n, config, `${vid}-clip-${esc(n.id)}`)}`
        : "",
      textMarkup(
        "dg-label",
        n.lines,
        n.x + n.textBox.cx,
        n.y + n.textBox.cy,
        n.font,
      ),
      n.image && n.image.place !== "background" ? imageMarkup(n, config) : "",
      "</g>",
    );
  }
  const gf = groupFont(m, config);
  for (const g of laid.groups)
    out.push(
      `<text class="dg-group-label" x="${n2(g.x + 12 * k)}" y="${n2(g.y + 6 * k + gf.size)}" style="${esc(fontStyle(gf))}">${esc(g.label)}</text>`,
    );
  out.push("</svg>");
  return out.join("");
}
