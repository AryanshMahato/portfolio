import { type HostConfig, minLabelPx } from "./config";
import { type Description, describe } from "./describe";
import { renderedLabelPx, switchWidth } from "./floor";
import { layout } from "./layout";
import { cssColor, cssDash, esc } from "./packets";
import { parse } from "./parse";
import { renderSvg } from "./render";
import { validateConfigRefs } from "./shapes";
import type { Diagnostic, Model } from "./types";

export interface Rendered {
  id: string;
  /** A scoped <style> plus the wide and phone SVGs; place inside an element with `dg-root`. */
  html: string;
  description: Description;
  diagnostics: Diagnostic[];
  /** Container width (px) from which the wide layout shows. */
  switchWidth: number;
  /** Smallest rendered label (px) of the phone layout at the host's narrowest width. */
  phoneLabelPx: number;
}

/** CSS-safe id: lowercase letters, digits and dashes. */
export const safeId = (id: string) =>
  id.toLowerCase().replace(/[^a-z0-9-]+/g, "-");

function namedStyles(m: Model, id: string): string {
  return m.styles
    .map((st) => {
      // Values were checked by validateConfigRefs; anything unsafe is dropped here too.
      const stroke = st.stroke && cssColor(st.stroke);
      const fill = st.fill && cssColor(st.fill);
      const dash = st.dash && cssDash(st.dash);
      const decl = [
        stroke ? `stroke:${stroke}` : "",
        fill ? `fill:${fill}` : "",
        dash ? `stroke-dasharray:${dash}` : "",
      ]
        .filter(Boolean)
        .join(";");
      return decl
        ? `[data-dg="${id}"] .dg-style-${st.name} .dg-shape{${decl}}`
        : "";
    })
    .join("");
}

/** Parses, validates, lays out (wide and phone) and renders one diagram. Never throws on bad input. */
export async function renderDiagram(
  source: string,
  config: HostConfig,
  rawId: string,
): Promise<Rendered> {
  const id = safeId(rawId);
  const { model: m, diagnostics } = parse(source);
  const empty = {
    id,
    html: "",
    description: describe(m),
    switchWidth: 0,
    phoneLabelPx: 0,
  };
  if (diagnostics.some((d) => d.severity === "error"))
    return { ...empty, diagnostics };
  diagnostics.push(...validateConfigRefs(m, config));
  if (diagnostics.some((d) => d.severity === "error"))
    return { ...empty, diagnostics };

  const wide = await layout(m, config, "wide");
  const phone = await layout(m, config, "phone");
  const seen = new Set(diagnostics.map((d) => d.message));
  for (const d of [...wide.diagnostics, ...phone.diagnostics])
    if (!seen.has(d.message)) {
      seen.add(d.message);
      diagnostics.push(d);
    }
  const sw = switchWidth(m, wide, config);
  const phoneLabelPx = renderedLabelPx(m, phone, config.narrowest, config);
  // A `width` cap can keep the wide layout below the floor even where it shows.
  const wideLabelPx = renderedLabelPx(m, wide, sw, config);
  if (wideLabelPx < minLabelPx(config) - 0.01)
    diagnostics.push({
      line: 1,
      column: 1,
      severity: "warning",
      message: `the wide layout's smallest label renders at ${wideLabelPx.toFixed(1)}px, below ${minLabelPx(config)}px: raise width or remove it`,
    });
  if (phoneLabelPx < minLabelPx(config))
    diagnostics.push({
      line: 1,
      column: 1,
      severity: "warning",
      message: `smallest label on the narrowest screen (${config.narrowest}px) is ${phoneLabelPx.toFixed(1)}px, below ${minLabelPx(config)}px: pin, regroup or split the diagram`,
    });
  const style = `@container (min-width: ${sw}px){[data-dg="${esc(id)}"] .dg-wide{display:block}[data-dg="${esc(id)}"] .dg-phone{display:none}}${namedStyles(m, id)}`;
  return {
    id,
    html: `<style>${style}</style>${renderSvg(m, wide, config, id)}${renderSvg(m, phone, config, id)}`,
    description: describe(m),
    diagnostics,
    switchWidth: sw,
    phoneLabelPx,
  };
}
