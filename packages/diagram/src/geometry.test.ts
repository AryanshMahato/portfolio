import { describe, expect, it } from "vitest";
import { defineConfig, type HostConfig } from "./config";
import { resolveFont, textWidth, wrapText } from "./measure";
import { parse } from "./parse";
import { clipToOutline, sizeNode, validateConfigRefs } from "./shapes";

const config: HostConfig = defineConfig({
  fonts: {
    mono: { family: "monospace", advance: 0.6 },
    sans: { family: "sans-serif", advance: 0.56 },
  },
  defaultFont: "mono",
  images: {
    logo: (name) =>
      name === "react" ? { viewBox: "0 0 24 24", body: "<path/>" } : undefined,
  },
  narrowest: 324,
});

const mono13 = resolveFont({}, {}, config, 13);

function node(src: string, extra = "") {
  const { model, diagnostics } = parse(
    `${extra}\nnode a "Auth service" ${src}\nnode b "B"\na -> b`,
  );
  return { model, n: model.nodes[0], diagnostics };
}

describe("measure", () => {
  it("textWidth follows the font advance and size", () => {
    expect(textWidth("abcd", mono13)).toBeCloseTo(4 * 0.6 * 13);
    const sans = resolveFont({ font: "sans" }, {}, config, 13);
    expect(textWidth("abcd", sans)).toBeLessThan(textWidth("abcd", mono13));
  });

  it("wrapText wraps on spaces to the width and caps lines", () => {
    const lines = wrapText("Managers, tech leads and leadership", 120, mono13);
    expect(lines.length).toBeLessThanOrEqual(3);
    for (const l of lines)
      expect(textWidth(l, mono13)).toBeLessThanOrEqual(120);
    expect(wrapText("Supercalifragilistic", 40, mono13)).toEqual([
      "Supercalifragilistic",
    ]);
  });
});

describe("sizeNode", () => {
  it("explicit sizes win", () => {
    const sz = (props: string) => {
      const { model, n } = node(props);
      const s = sizeNode(n, model, config, "wide");
      return [s.w, s.h];
    };
    expect(sz("{ w: 150, h: 52 }")).toEqual([150, 52]);
    expect(sz("{ shape: square, size: 92 }")).toEqual([92, 92]);
    expect(sz("{ shape: circle, r: 38 }")).toEqual([76, 76]);
    expect(sz("{ shape: cylinder, w: 100, h: 70, cap: 12 }")).toEqual([
      100, 70,
    ]);
  });

  it("auto sizes fit the label and image", () => {
    const plain = node("{ }");
    const left = node("{ image: logo:react left }");
    // A taller font so the label, not the 44px minimum, sets the height.
    const tall = node("{ fontSize: 20 }");
    const top = node("{ fontSize: 20, image: logo:react top }");
    const p = sizeNode(plain.n, plain.model, config, "wide");
    const l = sizeNode(left.n, left.model, config, "wide");
    const t = sizeNode(top.n, top.model, config, "wide");
    const th = sizeNode(tall.n, tall.model, config, "wide");
    expect(l.w - p.w).toBeCloseTo(18 + 8);
    expect(t.h - th.h).toBeCloseTo(18 + 6);
    expect(p.w).toBeGreaterThanOrEqual(textWidth("Auth service", p.font));
  });

  it("scale multiplies sizes and fonts", () => {
    const one = node("{ w: 120, h: 50 }");
    const big = node("{ w: 120, h: 50 }", 'diagram "T" { scale: 1.5 }');
    const a = sizeNode(one.n, one.model, config, "wide");
    const b = sizeNode(big.n, big.model, config, "wide");
    expect(b.w).toBeCloseTo(a.w * 1.5);
    expect(b.h).toBeCloseTo(a.h * 1.5);
    expect(b.font.size).toBeCloseTo(a.font.size * 1.5);
  });

  it("font overrides beat diagram defaults", () => {
    const { model, n } = node(
      "{ fontSize: 16 }",
      'diagram "T" { fontSize: 13 }',
    );
    expect(sizeNode(n, model, config, "wide").font.size).toBe(16);
    const bad = node("{ font: comic }");
    const errs = validateConfigRefs(bad.model, config);
    expect(errs).toHaveLength(1);
    expect(errs[0].message).toContain('unknown font "comic"');
    expect(errs[0].line).toBe(2);
  });

  it("unknown image prefix or name is an error", () => {
    const a = node("{ image: icon:x left }");
    const b = node("{ image: logo:nope left }");
    const c = node("{ image: https://x.dev/a.svg left }");
    expect(validateConfigRefs(a.model, config)[0].message).toContain(
      'unknown image source "icon"',
    );
    expect(validateConfigRefs(b.model, config)[0].message).toContain(
      'unknown image "logo:nope"',
    );
    expect(validateConfigRefs(c.model, config)).toEqual([]);
  });

  it("unknown style is an error, declared and built-in styles are not", () => {
    const bad = node("{ style: loud }");
    expect(validateConfigRefs(bad.model, config)[0].message).toContain(
      'unknown style "loud"',
    );
    const ok = node("{ style: hot }", "style hot { stroke: #f00 }");
    expect(validateConfigRefs(ok.model, config)).toEqual([]);
    const builtIn = node("{ style: external }");
    expect(validateConfigRefs(builtIn.model, config)).toEqual([]);
  });
});

describe("clipToOutline puts edge ends on the shape", () => {
  it("circle", () => {
    const c = { x: 0, y: 0, w: 80, h: 80, shape: "circle" as const };
    const mid = [
      { x: -20, y: 40 },
      { x: 0, y: 40 },
    ];
    clipToOutline(mid, c, false);
    expect(mid[1].x).toBeCloseTo(0);
    const low = [
      { x: -20, y: 60 },
      { x: 0, y: 60 },
    ];
    clipToOutline(low, c, false);
    expect(low[1].x).toBeCloseTo(40 - Math.sqrt(40 ** 2 - 20 ** 2));
  });

  it("triangle", () => {
    const t = { x: 0, y: 0, w: 80, h: 80, shape: "triangle" as const };
    const pts = [
      { x: 0, y: 40 },
      { x: -20, y: 40 },
    ];
    clipToOutline(pts, t, true);
    expect(pts[0].x).toBeCloseTo(20);
  });

  it("cylinder top", () => {
    const c = {
      x: 0,
      y: 0,
      w: 100,
      h: 60,
      shape: "cylinder" as const,
      cap: 10,
    };
    const pts = [
      { x: 90, y: -20 },
      { x: 90, y: 0 },
    ];
    clipToOutline(pts, c, false);
    expect(pts[1].y).toBeCloseTo(2);
  });
});
