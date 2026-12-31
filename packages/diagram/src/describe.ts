import type { Model } from "./types";

export interface Description {
  nodes: {
    id: string;
    label: string;
    hover?: string;
    /** Connections from this node; undirected ones are listed under both ends. */
    out: { to: string; label?: string; undirected?: true }[];
  }[];
  steps: { title: string; ids: string[]; labels: string[] }[];
  stepMode: "hover" | "scroll";
}

/** Plain-text facts of a diagram, for an accessible components list and step list. */
export function describe(m: Model): Description {
  const label = new Map(m.nodes.map((n) => [n.id, n.label]));
  const conn = (to: string, text?: string, undirected = false) => ({
    to: label.get(to) ?? to,
    ...(text ? { label: text } : {}),
    ...(undirected ? { undirected: true as const } : {}),
  });
  return {
    nodes: m.nodes.map((n) => ({
      id: n.id,
      label: n.label,
      ...(n.hover ? { hover: n.hover } : {}),
      out: m.edges.flatMap((e) => {
        const u = e.kind === "undirected";
        if (e.from === n.id) return [conn(e.to, e.label, u)];
        if ((u || e.kind === "twoWay") && e.to === n.id)
          return [conn(e.from, e.label, u)];
        return [];
      }),
    })),
    steps: m.steps.map((s) => ({
      title: s.title,
      ids: s.ids,
      labels: s.ids.map((id) => label.get(id) ?? id),
    })),
    stepMode: m.settings.steps,
  };
}
