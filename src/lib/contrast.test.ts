import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// WCAG AA for normal text: 4.5:1. Tokens are read from globals.css so the test follows the CSS.
const css = readFileSync("src/app/globals.css", "utf8");

function block(selector: string): Record<string, string> {
  const start = css.indexOf(selector);
  const body = css.slice(css.indexOf("{", start) + 1, css.indexOf("}", start));
  return Object.fromEntries(
    [...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [
      m[1],
      m[2].trim(),
    ]),
  );
}

type Rgba = [number, number, number, number];
function parse(c: string): Rgba {
  if (c.startsWith("#")) {
    const n = Number.parseInt(c.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1];
  }
  const [r, g, b, a = "1"] = c
    .replace(/rgba?\(|\)/g, "")
    .split(",")
    .map((s) => s.trim());
  return [Number(r), Number(g), Number(b), Number(a)];
}
const blend = (fg: Rgba, bg: Rgba): Rgba => {
  const a = fg[3];
  return [0, 1, 2].map((i) => fg[i] * a + bg[i] * (1 - a)).concat(1) as Rgba;
};
const lum = ([r, g, b]: Rgba) => {
  const ch = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
};
const ratio = (a: Rgba, b: Rgba) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe.each([
  ["dark", ':root[data-theme="dark"]'],
  ["light", ':root[data-theme="light"]'],
])("%s theme text contrast", (_name, selector) => {
  const t = block(selector);
  for (const surface of ["bg", "panel", "panel-2"]) {
    for (const text of ["fg", "muted", "faint", "accent"]) {
      it(`${text} on ${surface} meets AA`, () => {
        const bg = parse(t[surface]);
        expect(ratio(blend(parse(t[text]), bg), bg)).toBeGreaterThanOrEqual(
          4.5,
        );
      });
    }
  }
  it("on-accent on accent meets AA", () => {
    expect(
      ratio(parse(t["on-accent"]), parse(t.accent)),
    ).toBeGreaterThanOrEqual(4.5);
  });
});
