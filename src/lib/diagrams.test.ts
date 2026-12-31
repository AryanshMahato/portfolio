import { existsSync } from "node:fs";
import { join } from "node:path";
import { layout, parse } from "@aryansh/diagram";
import { describe, expect, it } from "vitest";
import { home, projects } from "@/content";
import { compileDiagram, readDiagramSource } from "@/lib/diagrams";
import config from "../../diagram.config";

type Box = { x: number; y: number; w: number; h: number };
type Pt = { x: number; y: number };
const area = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
/** An orthogonal segment passing through a box's interior (shrunk by 1px). */
function crosses(a: Pt, b: Pt, r: Box): boolean {
  const [x0, x1, y0, y1] = [r.x + 1, r.x + r.w - 1, r.y + 1, r.y + r.h - 1];
  if (Math.abs(a.y - b.y) < 0.5)
    return (
      a.y > y0 && a.y < y1 && Math.max(a.x, b.x) > x0 && Math.min(a.x, b.x) < x1
    );
  return (
    a.x > x0 && a.x < x1 && Math.max(a.y, b.y) > y0 && Math.min(a.y, b.y) < y1
  );
}

const flagships = projects.filter((p) => p.tier === "flagship");
const names = [
  ...flagships.map((p) => p.slug),
  ...home.featured.flatMap((slug) =>
    existsSync(
      join(process.cwd(), "src/content/diagrams", `${slug}.preview.diagram`),
    )
      ? [`${slug}.preview`]
      : [],
  ),
];

describe("portfolio diagrams", () => {
  it("there is a case-study and a preview diagram to check", () => {
    expect(names.filter((n) => !n.endsWith(".preview"))).toHaveLength(
      flagships.length,
    );
    expect(names.filter((n) => n.endsWith(".preview")).length).toBeGreaterThan(
      0,
    );
  });

  for (const name of names) {
    it(`${name} compiles with no errors or warnings`, async () => {
      const r = await compileDiagram(name, readDiagramSource(name), name);
      expect(r.diagnostics).toEqual([]);
    });

    it(`${name} meets the 11px floor at the narrowest width`, async () => {
      const r = await compileDiagram(name, readDiagramSource(name), name);
      expect(r.phoneLabelPx).toBeGreaterThanOrEqual(11);
    });
  }

  // The owner redraws these files; the engine's layout promises are the regression net.
  for (const name of names)
    for (const variant of ["wide", "phone"] as const)
      it(`${name} ${variant}: no edge crosses a node, ends stay apart, labels clear of nodes`, async () => {
        const m = parse(readDiagramSource(name)).model;
        const l = await layout(m, config, variant);
        for (const e of l.edges) {
          for (const n of l.nodes)
            if (n.id !== e.from && n.id !== e.to)
              for (let k = 1; k < e.points.length; k++)
                expect(
                  crosses(e.points[k - 1], e.points[k], n),
                  `${e.from}->${e.to} crosses ${n.id}`,
                ).toBe(false);
          if (e.label)
            for (const n of l.nodes)
              expect(
                area(e.label, n),
                `${e.from}->${e.to} label on ${n.id}`,
              ).toBe(0);
        }
        const ends = new Map<string, Pt[]>();
        for (const e of l.edges) {
          ends.set(e.from, [...(ends.get(e.from) ?? []), e.points[0]]);
          ends.set(e.to, [
            ...(ends.get(e.to) ?? []),
            e.points[e.points.length - 1],
          ]);
        }
        for (const [id, list] of ends)
          for (let i = 0; i < list.length; i++)
            for (let j = i + 1; j < list.length; j++)
              expect(
                Math.hypot(list[i].x - list[j].x, list[i].y - list[j].y),
                id,
              ).toBeGreaterThanOrEqual(4);
      });

  it("compileDiagram reports file and line", async () => {
    await expect(
      compileDiagram("broken", 'node a "A"\na -> zz', "broken"),
    ).rejects.toThrow(/^broken\.diagram:2: unknown node "zz"/);
  });
});

describe("diagram preview theme", () => {
  it("comes from the site's own tokens, so the two cannot drift", () => {
    const css = config.themeCss ?? "";
    for (const v of [
      "bg",
      "panel",
      "fg",
      "muted",
      "line",
      "accent",
      "accent-2",
    ])
      expect(css).toMatch(new RegExp(`--dg-${v}:\\s*var\\(--`));
    // Both themes' accent values, as globals.css defines them.
    expect(css).toContain("--accent: #c6f24e");
    expect(css).toMatch(/:root\[data-theme="light"\]\s*\{[^}]*--accent:/);
  });
});
