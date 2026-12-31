import { describe, expect, it } from "vitest";
import { renderedLabelPx } from "./floor";
import { type Laid, layout, pinWarnings } from "./layout";
import { fixture, model, testConfig } from "./test-support";

const variants = ["wide", "phone"] as const;
const fixtures = ["kitchen-sink", "fan-out"];

type Box = { x: number; y: number; w: number; h: number };
function segmentHitsBox(
  a: { x: number; y: number },
  b: { x: number; y: number },
  r: Box,
): boolean {
  const x0 = r.x + 1;
  const x1 = r.x + r.w - 1;
  const y0 = r.y + 1;
  const y1 = r.y + r.h - 1;
  if (Math.abs(a.y - b.y) < 0.5) {
    const lo = Math.min(a.x, b.x);
    const hi = Math.max(a.x, b.x);
    return a.y > y0 && a.y < y1 && hi > x0 && lo < x1;
  }
  const lo = Math.min(a.y, b.y);
  const hi = Math.max(a.y, b.y);
  return a.x > x0 && a.x < x1 && hi > y0 && lo < y1;
}

async function laidOut(name: string, variant: "wide" | "phone"): Promise<Laid> {
  return layout(model(fixture(name)), testConfig, variant);
}

describe("layout", () => {
  for (const name of fixtures)
    for (const v of variants) {
      it(`${name} ${v}: every node and group gets a box inside the diagram`, async () => {
        const l = await laidOut(name, v);
        for (const n of [...l.nodes, ...l.groups]) {
          expect(n.x).toBeGreaterThanOrEqual(0);
          expect(n.y).toBeGreaterThanOrEqual(0);
          expect(n.x + n.w).toBeLessThanOrEqual(l.width + 0.5);
          expect(n.y + n.h).toBeLessThanOrEqual(l.height + 0.5);
        }
        const m = model(fixture(name));
        for (const g of l.groups) {
          const def = m.groups.find((d) => d.id === g.id);
          for (const id of def?.members ?? []) {
            const inner =
              l.nodes.find((n) => n.id === id) ??
              l.groups.find((x) => x.id === id);
            if (!inner) throw new Error(id);
            expect(inner.x).toBeGreaterThanOrEqual(g.x);
            expect(inner.y).toBeGreaterThanOrEqual(g.y);
            expect(inner.x + inner.w).toBeLessThanOrEqual(g.x + g.w + 0.5);
            expect(inner.y + inner.h).toBeLessThanOrEqual(g.y + g.h + 0.5);
          }
        }
      });

      it(`${name} ${v}: no edge passes through a node it does not join`, async () => {
        const l = await laidOut(name, v);
        for (const e of l.edges)
          for (const n of l.nodes) {
            if (n.id === e.from || n.id === e.to) continue;
            for (let k = 1; k < e.points.length; k++)
              expect(
                segmentHitsBox(e.points[k - 1], e.points[k], n),
                `${e.from}->${e.to} crosses ${n.id}`,
              ).toBe(false);
          }
      });

      it(`${name} ${v}: edge ends never share an attachment point`, async () => {
        const l = await laidOut(name, v);
        const ends = new Map<string, { x: number; y: number; e: string }[]>();
        const add = (id: string, p: { x: number; y: number }, e: string) =>
          ends.set(id, [...(ends.get(id) ?? []), { ...p, e }]);
        for (const e of l.edges) {
          const tag = `${e.from}->${e.to}:${e.lane ?? ""}`;
          add(e.from, e.points[0], tag);
          add(e.to, e.points[e.points.length - 1], tag);
        }
        for (const [id, list] of ends)
          for (let i = 0; i < list.length; i++)
            for (let j = i + 1; j < list.length; j++)
              expect(
                Math.hypot(list[i].x - list[j].x, list[i].y - list[j].y),
                `${id}: ${list[i].e} and ${list[j].e}`,
              ).toBeGreaterThanOrEqual(4);
      });

      it(`${name} ${v}: two-way lanes are parallel offsets of one route`, async () => {
        const l = await laidOut(name, v);
        const fwd = l.edges.filter((e) => e.lane === "forward");
        expect(fwd.length).toBeGreaterThan(0);
        for (const f of fwd) {
          const r = l.edges.find(
            (e) => e.lane === "return" && e.index === f.index,
          );
          if (!r) throw new Error("no return lane");
          expect(r.from).toBe(f.to);
          expect(r.points).toHaveLength(f.points.length);
          const n = f.points.length;
          for (let k = 1; k < n; k++) {
            const a = f.points[k - 1];
            const b = f.points[k];
            const c = r.points[n - k];
            const horizontal = Math.abs(a.y - b.y) < 0.5;
            if (horizontal) expect(Math.abs(a.y - c.y)).toBeCloseTo(8, 0);
            else expect(Math.abs(a.x - c.x)).toBeCloseTo(8, 0);
          }
        }
      });
    }

  const chain = `node a "A"\nnode b "B"\nnode c "C"\nnode d "D"\na -> b\nb -> c\na -> d\n`;
  const layers = (l: Laid) => {
    const xs = [...new Set(l.nodes.map((n) => Math.round(n.x)))].sort(
      (p, q) => p - q,
    );
    return (id: string) =>
      xs.indexOf(Math.round(l.nodes.find((n) => n.id === id)?.x ?? -1));
  };

  it("a pin puts the node in that column", async () => {
    const free = await layout(model(chain), testConfig, "wide");
    expect(layers(free)("d")).toBe(1);
    const pinned = await layout(
      model(`${chain}pin d at 2, 0`),
      testConfig,
      "wide",
    );
    expect(layers(pinned)("d")).toBe(2);
    expect(pinWarnings(model(`${chain}pin d at 2, 0`), pinned)).toEqual([]);
  });

  it("pinWarnings names a pin that was not honoured", async () => {
    const m = model(`${chain}pin d at 2, 0`);
    const free = await layout(model(chain), testConfig, "wide");
    const warnings = pinWarnings(m, free);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatchObject({ severity: "warning", line: 8 });
    expect(warnings[0].message).toContain('pin "d"');
  });

  it("wide flows left to right, phone top to bottom", async () => {
    const m = model(`node a "A"\nnode b "B"\nnode c "C"\na -> b\nb -> c`);
    const wide = await layout(m, testConfig, "wide");
    const phone = await layout(m, testConfig, "phone");
    const at = (l: Laid, id: string) => l.nodes.find((n) => n.id === id);
    expect(at(wide, "a")?.x).toBeLessThan(at(wide, "b")?.x ?? 0);
    expect(at(wide, "b")?.x).toBeLessThan(at(wide, "c")?.x ?? 0);
    expect(at(phone, "a")?.y).toBeLessThan(at(phone, "b")?.y ?? 0);
    expect(at(phone, "b")?.y).toBeLessThan(at(phone, "c")?.y ?? 0);
  });

  it("phone layouts stack a wide fan-out to meet the label floor", async () => {
    const kids = ["one", "two", "three", "four", "five"];
    const src = `node api "API gateway"\nnode db "Database" { shape: cylinder }\n${kids
      .map((k) => `node ${k} "Service ${k}"\napi -> ${k}\n${k} -> db`)
      .join("\n")}`;
    const m = model(src);
    const phone = await layout(m, testConfig, "phone");
    expect(
      renderedLabelPx(m, phone, testConfig.narrowest, testConfig),
    ).toBeGreaterThanOrEqual(11);
  });

  it("groups use the diagram's spacing, not ELK's defaults", async () => {
    const src = `diagram "T" { layerGap: 90 }\nnode a "A"\nnode b "B"\na -> b\ngroup g "G" { a, b }`;
    const l = await layout(
      model(src.replace("{ layerGap: 90 }", "{ layerGap: 90, labels: none }")),
      testConfig,
      "wide",
    );
    const [a, b] = ["a", "b"].map((id) => l.nodes.find((n) => n.id === id));
    if (!a || !b) throw new Error("missing");
    expect(b.x - (a.x + a.w)).toBeGreaterThanOrEqual(90);
  });

  it("layout is deterministic", async () => {
    const a = await laidOut("kitchen-sink", "wide");
    const b = await laidOut("kitchen-sink", "wide");
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  describe("odd diagrams lay out", () => {
    const cases = {
      "two nodes, one edge": `node a "A"\nnode b "B"\na -> b`,
      "an isolated node": `node a "A"\nnode b "B"\nnode c "Alone"\na -> b`,
      "undirected only": `node a "A"\nnode b "B"\na -- b`,
      "no edges": `node a "A"\nnode b "B"`,
    };
    for (const [name, src] of Object.entries(cases))
      it(name, async () => {
        for (const v of variants) {
          const l = await layout(model(src), testConfig, v);
          expect(l.nodes).toHaveLength(model(src).nodes.length);
          for (const n of l.nodes)
            expect(Number.isFinite(n.x + n.y)).toBe(true);
        }
      });
  });
});
