import { describe, expect, it } from "vitest";
import { renderDiagram } from "./compile";
import { describe as describeModel } from "./describe";
import { renderedLabelPx, smallestFont, switchWidth } from "./floor";
import { layout } from "./layout";
import { renderSvg } from "./render";
import { fixture, model, testConfig } from "./test-support";

const count = (s: string, re: RegExp) => (s.match(re) ?? []).length;

describe("renderSvg", () => {
  it("renders every node, edge, group and packet with the contract attributes", async () => {
    const m = model(fixture("kitchen-sink"));
    const l = await layout(m, testConfig, "wide");
    const svg = renderSvg(m, l, testConfig, "ks");
    expect(svg).toMatch(/^<svg class="dg-svg dg-wide"/);
    for (const attr of [
      'data-dg-variant="wide"',
      "data-dg-min-font=",
      'data-dg-steps="hover"',
      'data-dg-labels="hover"',
      'role="img"',
      'aria-label="Order pipeline (demo): Storefront, API gateway',
      "viewBox=",
      "max-width:",
    ])
      expect(svg).toContain(attr);
    expect(count(svg, /class="dg-node /g)).toBe(m.nodes.length);
    const twoWay = m.edges.filter((e) => e.kind === "twoWay").length;
    expect(count(svg, /class="dg-edge/g)).toBe(m.edges.length + twoWay);
    expect(count(svg, /class="dg-group"/g)).toBe(m.groups.length);
    expect(count(svg, /class="dg-group-label"/g)).toBe(m.groups.length);
    // cache -- db: undirected, no marker and no packets.
    expect(svg).toMatch(
      /class="dg-edge dg-undirected"[^>]*data-from="cache"[^>]*data-to="db"(?![^>]*marker-end)/,
    );
    expect(svg).not.toMatch(/class="dg-packet" data-from="cache"/);
    expect(svg).toContain('data-hover="Issues and checks tokens"');
    expect(svg).toContain('data-hover-at="top"');
    expect(svg).toContain('data-hover-anchor="cursor"');
    expect(svg).toMatch(/data-node="dash"(?![^>]*data-highlight)/);
    expect(svg).toMatch(/data-node="gw"[^>]*data-highlight/);
  });

  it("paints groups, edges, labels, packets, nodes, then group labels", async () => {
    const m = model(fixture("kitchen-sink"));
    const svg = renderSvg(
      m,
      await layout(m, testConfig, "wide"),
      testConfig,
      "ks",
    );
    const order = [
      'class="dg-group"',
      'class="dg-edge',
      'class="dg-elabel"',
      'class="dg-packets"',
      'class="dg-node ',
      'class="dg-group-label"',
    ];
    const at = order.map((s) => svg.indexOf(s));
    expect(at.every((v) => v >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  it("escapes text", async () => {
    const src = `node a "A & <B> \\"C\\" é" { hover: "x < y" }\nnode b "B"\na -> b "a&b"`;
    const m = model(src.replace('\\"C\\"', "C"));
    const svg = renderSvg(
      m,
      await layout(m, testConfig, "wide"),
      testConfig,
      "t",
    );
    expect(svg).toContain("A &amp; &lt;B&gt; C é");
    expect(svg).toContain('data-hover="x &lt; y"');
    expect(svg).toContain("a&amp;b");
    expect(svg).not.toContain("<B>");
    expect(describeModel(m).nodes[0]).toMatchObject({
      label: "A & <B> C é",
      hover: "x < y",
    });
  });

  it("describes an undirected edge under both of its ends", () => {
    const m = model(
      `node a "A"\nnode b "B"\nnode c "C"\na -- b "link"\nb -> c`,
    );
    const d = describeModel(m);
    expect(d.nodes.find((n) => n.id === "a")?.out).toEqual([
      { to: "B", label: "link", undirected: true },
    ]);
    expect(d.nodes.find((n) => n.id === "b")?.out).toEqual([
      { to: "A", label: "link", undirected: true },
      { to: "C" },
    ]);
  });

  it("ids are prefixed per diagram", async () => {
    const m = model(fixture("kitchen-sink"));
    const l = await layout(m, testConfig, "wide");
    const one = renderSvg(m, l, testConfig, "one");
    const two = renderSvg(m, l, testConfig, "two");
    const ids = (s: string) =>
      [...s.matchAll(/\sid="([^"]+)"/g)].map((x) => x[1]);
    const a = new Set(ids(one));
    expect(ids(two).some((x) => a.has(x))).toBe(false);
    for (const href of [...one.matchAll(/<mpath href="#([^"]+)"/g)].map(
      (x) => x[1],
    ))
      expect(a.has(href), href).toBe(true);
  });

  it("no colour unless the file gives one", async () => {
    const m = model(fixture("kitchen-sink"));
    const svg = renderSvg(
      m,
      await layout(m, testConfig, "wide"),
      testConfig,
      "ks",
    );
    expect(svg).not.toMatch(/#[0-9a-fA-F]{3,6}\b/);
    expect(svg).not.toContain("rgb(");
    const r = await renderDiagram(
      `style hot { stroke: #ff0000 }\nnode a "A" { style: hot }\nnode b "B"\na -> b`,
      testConfig,
      "hot",
    );
    const style = r.html.slice(0, r.html.indexOf("</style>"));
    expect(style).toContain("#ff0000");
    expect(r.html.slice(r.html.indexOf("</style>"))).not.toContain("#ff0000");
  });

  it("packets follow the flow", async () => {
    const src = `node a "A"\nnode b "B"\nnode c "C"\na -> b { flow: stream, count: 3 }\nb -> c { flow: event }\na -> c { flow: none }`;
    const m = model(src);
    const svg = renderSvg(
      m,
      await layout(m, testConfig, "wide"),
      testConfig,
      "p",
    );
    expect(count(svg, /class="dg-packet" data-from="a" data-to="b"/g)).toBe(3);
    expect(svg).toMatch(/data-from="b" data-to="c"[\s\S]*?keyPoints="0;1;1"/);
    expect(count(svg, /class="dg-packet" data-from="a" data-to="c"/g)).toBe(0);
    for (const b of [...svg.matchAll(/begin="([^"]+)"/g)].map((x) =>
      Number.parseFloat(x[1]),
    ))
      expect(b).toBeLessThanOrEqual(0);
  });

  it("a one-lane request sends a dot back along the same path", async () => {
    const src = `node a "A"\nnode b "B"\nnode c "C"\na -> b\nb <-> c`;
    const m = model(src);
    const svg = renderSvg(
      m,
      await layout(m, testConfig, "wide"),
      testConfig,
      "r",
    );
    const ab = [
      ...svg.matchAll(
        /<circle class="dg-packet" data-from="a" data-to="b"[\s\S]*?<\/circle>/g,
      ),
    ].map((x) => x[0]);
    expect(ab).toHaveLength(2);
    expect(ab.filter((d) => d.includes('keyPoints="1;0"'))).toHaveLength(1);
    // Two lanes already carry the reply: one dot each way, no reversed copy.
    expect(svg).not.toMatch(
      /data-from="b" data-to="c"[^>]*>[^<]*<animateMotion[^>]*keyPoints="1;0"/,
    );
    expect(
      count(
        svg,
        /class="dg-packet" data-from="(b" data-to="c|c" data-to="b)"/g,
      ),
    ).toBe(2);
  });

  it("images render inline", async () => {
    const m = model(
      `node a "A" { image: logo:react left }\nnode b "B" { image: logo:docker background }\na -> b`,
    );
    const svg = renderSvg(
      m,
      await layout(m, testConfig, "wide"),
      testConfig,
      "i",
    );
    expect(svg).toMatch(
      /<svg class="dg-img" x="[^"]+" y="[^"]+" width="[^"]+" height="[^"]+" viewBox="0 0 24 24"><path[^>]*data-logo="react"/,
    );
    expect(svg).toContain('class="dg-img dg-img-bg"');
    // The background image comes before the label inside its node.
    const node = svg.slice(svg.indexOf('data-node="b"'));
    expect(node.indexOf("dg-img-bg")).toBeLessThan(node.indexOf("dg-label"));
  });

  it("font settings reach the text", async () => {
    const m = model(
      `diagram "T" { font: sans }\nnode a "A" { fontSize: 16, fontWeight: 700, fontStyle: italic }\nnode b "B"\na -> b`,
    );
    const svg = renderSvg(
      m,
      await layout(m, testConfig, "wide"),
      testConfig,
      "f",
    );
    const a = svg.slice(svg.indexOf('data-node="a"'));
    expect(a).toMatch(
      /class="dg-label"[^>]*style="font-family:sans-serif;font-size:16px;font-weight:700;font-style:italic"/,
    );
  });
});

describe("describe", () => {
  it("lists notes, connections and steps", () => {
    const m = model(
      `node a "A" { hover: "Note" }\nnode b "B"\nnode c "C"\na -> b "x"\nb <-> c\nstep "One" { a, b }`,
    );
    const d = describeModel(m);
    expect(d.nodes[0]).toEqual({
      id: "a",
      label: "A",
      hover: "Note",
      out: [{ to: "B", label: "x" }],
    });
    expect(d.nodes[1].out).toEqual([{ to: "C" }]);
    expect(d.nodes[2].out).toEqual([{ to: "B" }]);
    expect(d.steps).toEqual([
      { title: "One", ids: ["a", "b"], labels: ["A", "B"] },
    ]);
    expect(d.stepMode).toBe("hover");
  });
});

describe("floor", () => {
  it("renderedLabelPx and switchWidth follow the maths", async () => {
    const m = model(fixture("fan-out"));
    const wide = await layout(m, testConfig, "wide");
    const font = smallestFont(m, wide);
    const view = Number(
      renderSvg(m, wide, testConfig, "x").match(
        /viewBox="[^ ]+ [^ ]+ ([^ ]+)/,
      )?.[1],
    );
    const maxW = (view * 16) / font;
    expect(renderedLabelPx(m, wide, 500, testConfig)).toBeCloseTo(
      (font * Math.min(500, maxW)) / view,
    );
    expect(renderedLabelPx(m, wide, 5000, testConfig)).toBeCloseTo(16);
    expect(switchWidth(m, wide, testConfig)).toBe(
      Math.max(720, Math.ceil((view * 11) / font)),
    );
  });

  it("a wide phone layout misses the floor", async () => {
    // A small diagram scales up to its container, so only a wide phone layout can miss.
    const chain = ["a", "b", "c", "d", "e", "f"];
    const src = `diagram "T" { phone: right }\n${chain.map((n) => `node ${n} "Service ${n}"`).join("\n")}\n${chain
      .slice(1)
      .map((n, i) => `${chain[i]} -> ${n}`)
      .join("\n")}`;
    const r = await renderDiagram(src, testConfig, "tiny");
    expect(r.phoneLabelPx).toBeLessThan(11);
    expect(
      r.diagnostics.some(
        (d) =>
          d.severity === "warning" &&
          d.message.includes("smallest label on the narrowest screen"),
      ),
    ).toBe(true);
  });
});

describe("note font", () => {
  it("note font settings ride on the SVG only when set", async () => {
    const plain = await renderDiagram(
      `node a "A"\nnode b "B"\na -> b`,
      testConfig,
      "p",
    );
    expect(plain.html).not.toContain("data-dg-note-style");
    const r = await renderDiagram(
      `diagram "T" { noteFont: sans, noteSize: 16, noteWeight: 600 }\nnode a "A"\nnode b "B"\na -> b`,
      testConfig,
      "n",
    );
    expect(r.html).toContain(
      'data-dg-note-style="font-family:sans-serif;font-size:16px;font-weight:600;font-style:normal"',
    );
  });
});

describe("width setting", () => {
  it("a width too narrow for the wide layout is a warning", async () => {
    const chain = ["a", "b", "c", "d", "e", "f"];
    const src = `diagram "T" { width: 300 }\n${chain.map((n) => `node ${n} "Service ${n}"`).join("\n")}\n${chain
      .slice(1)
      .map((n, i) => `${chain[i]} -> ${n}`)
      .join("\n")}`;
    const r = await renderDiagram(src, testConfig, "narrow");
    expect(
      r.diagnostics.some(
        (d) => d.severity === "warning" && d.message.includes("wide layout"),
      ),
    ).toBe(true);
  });
});

describe("renderDiagram", () => {
  it("returns both SVGs and the scoped switch", async () => {
    const r = await renderDiagram(fixture("kitchen-sink"), testConfig, "ks");
    expect(r.diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(r.html).toMatch(/^<style>/);
    expect(r.html).toContain(`@container (min-width: ${r.switchWidth}px)`);
    expect(r.html).toContain('[data-dg="ks"] .dg-wide');
    expect(count(r.html, /<svg class="dg-svg /g)).toBe(2);
    expect(r.description.nodes).toHaveLength(10);
  });

  it("errors stop rendering", async () => {
    const r = await renderDiagram(`node a "A"\na -> zz`, testConfig, "e");
    expect(r.html).toBe("");
    expect(r.diagnostics[0]).toMatchObject({ severity: "error", line: 2 });
  });
});
