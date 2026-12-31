import { describe, expect, it } from "vitest";
import { parse } from "./parse";
import { validateConfigRefs } from "./shapes";
import { testConfig } from "./test-support";

const errors = (src: string) =>
  parse(src).diagnostics.filter((d) => d.severity === "error");

const two = 'node a "A"\nnode b "B"\n';

describe("parse", () => {
  it("reads the diagram block", () => {
    const { model, diagnostics } = parse(`diagram "T" {
  direction: down, phone: right, gap: 40, layerGap: 70
  highlightOnHover: true, hoverAt: top, hoverAnchor: cursor
  labels: always, steps: scroll, width: 900, scale: 1.2
  font: sans, fontSize: 14, labelFont: mono, labelSize: 11, groupSize: 10, noteFont: sans
}
${two}a -> b`);
    expect(diagnostics).toEqual([]);
    const s = model.settings;
    expect(s).toMatchObject({
      title: "T",
      direction: "down",
      phone: "right",
      gap: 40,
      layerGap: 70,
      highlightOnHover: true,
      hoverAt: "top",
      hoverAnchor: "cursor",
      labels: "always",
      steps: "scroll",
      width: 900,
      scale: 1.2,
    });
    expect(s.nodeFont).toEqual({ font: "sans", size: 14 });
    expect(s.labelFont).toEqual({ font: "mono", size: 11 });
    expect(s.groupFont.size).toBe(10);
    expect(s.noteFont.font).toBe("sans");
    expect(
      parse(`diagram "T" { width: full }\n${two}`).model.settings.width,
    ).toBe("full");
  });

  it("applies defaults", () => {
    const { model } = parse(`${two}a -> b\na -- b`);
    expect(model.settings).toMatchObject({
      direction: "right",
      phone: "down",
      gap: 36,
      layerGap: 64,
      highlightOnHover: false,
      hoverAt: "right",
      hoverAnchor: "node",
      labels: "hover",
      steps: "hover",
      scale: 1,
    });
    expect(model.nodes[0].shape).toBe("rectangle");
    expect(model.edges.map((e) => e.flow)).toEqual(["request", "none"]);
  });

  it("reads nodes with every property", () => {
    const { model, diagnostics } = parse(`node a "A" { shape: rectangle }

node db "Orders DB" { shape: cylinder, w: 128, h: 70, cap: 12, radius: 4,
  image: logo:postgresql top, imageSize: 20, style: accent, hover: "a, b",
  highlightOnHover: false, hoverAt: left, hoverAnchor: cursor,
  fontWeight: 600, fontStyle: italic, fontSize: 12, font: mono }
a -> db`);
    expect(diagnostics).toEqual([]);
    const db = model.nodes[1];
    expect(db).toMatchObject({
      id: "db",
      label: "Orders DB",
      line: 3,
      shape: "cylinder",
      w: 128,
      h: 70,
      cap: 12,
      radius: 4,
      image: { ref: "logo:postgresql", place: "top", size: 20 },
      style: "accent",
      hover: "a, b",
      highlightOnHover: false,
      hoverAt: "left",
      hoverAnchor: "cursor",
      font: { font: "mono", size: 12, weight: 600, style: "italic" },
    });
  });

  it("reads every edge form", () => {
    const { model, diagnostics } = parse(`${two}node c "C"
a -> b "x" { flow: stream, speed: 1.6, count: 3, color: accent2, labelSize: 12 }
a <- c
a <-> c
b -- c`);
    expect(diagnostics).toEqual([]);
    const [e1, e2, e3, e4] = model.edges;
    expect(e1).toMatchObject({
      from: "a",
      to: "b",
      label: "x",
      kind: "directed",
      flow: "stream",
      speed: 1.6,
      count: 3,
      color: "accent2",
      font: { size: 12 },
      line: 4,
    });
    expect(e2).toMatchObject({ from: "c", to: "a", kind: "directed" });
    expect(e3).toMatchObject({ from: "a", to: "c", kind: "twoWay" });
    expect(model.edges).toHaveLength(4);
    expect(e4).toMatchObject({ kind: "undirected", flow: "none" });
  });

  it("reads groups, nested groups, pins, steps and styles", () => {
    const { model, diagnostics } = parse(`node gw "Gateway"
node router "Router"
node db "DB"
gw -> router
router -> db
group backend "Backend" { gw, processing }
group processing "P" { router } { gap: 20, layerGap: 30 }
pin db at 3, 1
step "Ingest" { gw, router }
style hot { stroke: #ff0000, dash: "4 2" }`);
    expect(diagnostics).toEqual([]);
    expect(model.groups).toEqual([
      {
        id: "backend",
        label: "Backend",
        members: ["gw", "processing"],
        line: 6,
      },
      {
        id: "processing",
        label: "P",
        members: ["router"],
        gap: 20,
        layerGap: 30,
        line: 7,
      },
    ]);
    expect(model.pins).toEqual([{ id: "db", col: 3, row: 1, line: 8 }]);
    expect(model.steps).toEqual([
      { title: "Ingest", ids: ["gw", "router"], line: 9 },
    ]);
    expect(model.styles).toEqual([
      { name: "hot", stroke: "#ff0000", dash: "4 2", line: 10 },
    ]);
  });

  it("strips comments but not // inside quotes or URLs", () => {
    const { model, diagnostics } = parse(`// header
node a "A" { image: https://x.dev/a.svg left } // note
node b "B // not a comment"
a -> b`);
    expect(diagnostics).toEqual([]);
    expect(model.nodes[0].image?.ref).toBe("https://x.dev/a.svg");
    expect(model.nodes[1].label).toBe("B // not a comment");
  });

  describe("reports errors with line and column, never throws", () => {
    const cases: [string, string, string, number][] = [
      [
        "unknown node in an edge",
        `${two}node db "DB"\na -> dbb`,
        'unknown node "dbb"',
        4,
      ],
      [
        "unknown node in a group",
        `${two}a -> b\ngroup g "G" { a, zz }`,
        'unknown node "zz"',
        4,
      ],
      [
        "unknown node in a step",
        `${two}a -> b\nstep "S" { qq }`,
        'unknown node "qq"',
        4,
      ],
      [
        "unknown node in a pin",
        `${two}a -> b\npin ww at 1, 1`,
        'unknown node "ww"',
        4,
      ],
      [
        "duplicate node id",
        `${two}node a "Again"\na -> b`,
        'duplicate node id "a"',
        3,
      ],
      [
        "unknown shape",
        `node a "A" { shape: hexagon }\nnode b "B"\na -> b`,
        'unknown shape "hexagon"',
        1,
      ],
      [
        "unknown property",
        `node a "A" { colour: red }\nnode b "B"\na -> b`,
        'unknown property "colour"',
        1,
      ],
      [
        "bad value",
        `diagram "T" { gap: wide }\n${two}a -> b`,
        'bad value "wide" for "gap"',
        1,
      ],
      ["self-loop", `${two}a -> a`, "connects a node to itself", 3],
      [
        "unclosed brace",
        `${two}a -> b\nnode c "C" { shape: circle\n`,
        "missing }",
        4,
      ],
      [
        "unreadable line",
        `${two}a -> b\nthis is nonsense`,
        'could not read "this is nonsense"',
        4,
      ],
      [
        "duplicate group id",
        `${two}a -> b\ngroup g "G" { a }\ngroup g "H" { b }`,
        'duplicate group id "g"',
        5,
      ],
      [
        "duplicate style name",
        `style hot { stroke: red }\nstyle hot { fill: blue }\n${two}a -> b`,
        'duplicate style "hot"',
        2,
      ],
      [
        "second diagram block",
        `diagram "A" { gap: 10 }\ndiagram "B" { gap: 20 }\n${two}a -> b`,
        "only one diagram block",
        2,
      ],
      [
        "duplicate step title",
        `${two}a -> b\nstep "S" { a }\nstep "S" { b }`,
        'duplicate step "S"',
        5,
      ],
      [
        "zero speed",
        `${two}a -> b { speed: 0 }`,
        '"speed" must be greater than 0',
        3,
      ],
      [
        "negative width",
        `node a "A" { w: -50 }\nnode b "B"\na -> b`,
        '"w" must be greater than 0',
        1,
      ],
      [
        "zero scale",
        `diagram "T" { scale: 0 }\n${two}a -> b`,
        '"scale" must be greater than 0',
        1,
      ],
      [
        "zero count",
        `${two}a -> b { flow: stream, count: 0 }`,
        '"count" must be greater than 0',
        3,
      ],
      [
        "two groups at one level",
        `${two}a -> b\ngroup g "G" { a }\ngroup h "H" { a }`,
        'node "a" is in two groups',
        5,
      ],
    ];
    for (const [name, src, message, line] of cases) {
      it(name, () => {
        const errs = errors(src);
        expect(errs.length, JSON.stringify(errs)).toBeGreaterThan(0);
        const hit = errs.find((e) => e.message.includes(message));
        expect(hit, JSON.stringify(errs)).toBeDefined();
        expect(hit?.line).toBe(line);
        expect(hit?.column).toBeGreaterThanOrEqual(1);
      });
    }

    it("suggests a close node id", () => {
      const errs = errors(`${two}node db "DB"\na -> dbb`);
      expect(errs[0].message).toContain('did you mean "db"');
    });
  });

  it("reads escaped quotes and backslashes in strings", () => {
    const { model, diagnostics } = parse(
      'node a "say \\"hi\\"" { hover: "a \\"b\\" c\\\\d" }\nnode b "B"\na -> b "x \\"y\\""',
    );
    expect(diagnostics).toEqual([]);
    expect(model.nodes[0].label).toBe('say "hi"');
    expect(model.nodes[0].hover).toBe('a "b" c\\d');
    expect(model.edges[0].label).toBe('x "y"');
  });

  it("keeps braces and // inside a quoted string that spans lines", () => {
    const { model, diagnostics } = parse(`node a "A" {
  hover: "one {
  two } // not a comment"
}
node b "B"
a -> b`);
    expect(diagnostics).toEqual([]);
    expect(model.nodes[0].hover).toBe("one {\n  two } // not a comment");
    expect(model.edges).toHaveLength(1);
  });

  it("warns when a property is set twice", () => {
    const { model, diagnostics } = parse(`${two}a -> b { speed: 1, speed: 2 }`);
    expect(model.edges[0].speed).toBe(2);
    expect(diagnostics).toEqual([
      expect.objectContaining({
        line: 3,
        severity: "warning",
        message: expect.stringContaining('"speed" is set twice'),
      }),
    ]);
  });

  it("records the diagram block's line", () => {
    expect(
      parse(`\n\ndiagram "T" { font: sans }\n${two}`).model.settings.line,
    ).toBe(3);
  });

  it("reports an unknown diagram font on the diagram block's line", () => {
    const { model } = parse(`\n\ndiagram "T" { font: nope }\n${two}`);
    expect(validateConfigRefs(model, testConfig)).toEqual([
      expect.objectContaining({
        line: 3,
        message: expect.stringContaining('"nope"'),
      }),
    ]);
  });

  it("an empty source gives an error, not a crash", () => {
    const { diagnostics } = parse("");
    expect(diagnostics[0].message).toContain("no nodes");
  });
});

describe("GRAMMAR.md", () => {
  it("its example parses cleanly", async () => {
    const { readFileSync } = await import("node:fs");
    const doc = readFileSync(`${__dirname}/../GRAMMAR.md`, "utf8");
    const example = doc
      .split("## Example")[1]
      ?.match(/```\n([\s\S]*?)```/)?.[1];
    expect(example).toBeTruthy();
    expect(parse(example ?? "").diagnostics).toEqual([]);
  });
});
