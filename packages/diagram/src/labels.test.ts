import { describe, expect, it } from "vitest";
import { coveredLabels } from "./labels";
import { type Laid, layout } from "./layout";
import { fixture, model, testConfig } from "./test-support";

type Box = { x: number; y: number; w: number; h: number };
const area = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

const labelled = (l: Laid) => l.edges.filter((e) => e.label);

describe("edge label placement", () => {
  it("no placed label overlaps a node or another label", async () => {
    const src = fixture("kitchen-sink").replace(
      "highlightOnHover: true",
      "highlightOnHover: true\n  labels: always",
    );
    const l = await layout(model(src), testConfig, "wide");
    const m = model(src);
    expect(labelled(l)).toHaveLength(m.edges.filter((e) => e.label).length);
    const boxes = labelled(l).map((e) => e.label as Box);
    for (const b of boxes) for (const n of l.nodes) expect(area(b, n)).toBe(0);
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++)
        expect(area(boxes[i], boxes[j])).toBe(0);
  });

  it("a short gap gets room from a second pass", async () => {
    const src = `diagram "T" { layerGap: 20 }\nnode a "A"\nnode b "B"\na <-> b "verify token"`;
    const withLabel = await layout(model(src), testConfig, "wide");
    const without = await layout(
      model(src.replace("layerGap: 20", "layerGap: 20, labels: none")),
      testConfig,
      "wide",
    );
    const box = labelled(withLabel)[0]?.label as Box;
    expect(box).toBeDefined();
    for (const n of withLabel.nodes) expect(area(box, n)).toBe(0);
    expect(withLabel.width).toBeGreaterThan(without.width);
  });

  it("the second pass only runs when needed", async () => {
    const src = `node a "A"\nnode b "B"\na -> b "x"`;
    const withLabel = await layout(model(src), testConfig, "wide");
    const without = await layout(
      model(`diagram "T" { labels: none }\n${src}`),
      testConfig,
      "wide",
    );
    expect(labelled(withLabel)).toHaveLength(1);
    expect(withLabel.width).toBe(without.width);
  });

  it("phone layouts carry no edge labels, and labels: none places none", async () => {
    const phone = await layout(
      model(fixture("kitchen-sink")),
      testConfig,
      "phone",
    );
    expect(labelled(phone)).toHaveLength(0);
    const none = await layout(
      model(
        fixture("kitchen-sink").replace(
          "steps: hover",
          "steps: hover, labels: none",
        ),
      ),
      testConfig,
      "wide",
    );
    expect(labelled(none)).toHaveLength(0);
  });

  it("finds labels that still cover a node", async () => {
    const m = model(`node a "A"\nnode b "B"\na -> b "x"`);
    const l = await layout(m, testConfig, "wide");
    expect(coveredLabels(l, m)).toEqual([]);
    const a = l.nodes[0];
    const e = l.edges[0];
    if (!e.label) throw new Error("no label");
    e.label = { ...e.label, x: a.x, y: a.y };
    expect(coveredLabels(l, m)).toEqual([0]);
  });
});
