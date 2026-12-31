import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(__dirname, "diagram.css"), "utf8");

describe("diagram.css", () => {
  it("sits in one named layer, so hosts can order and override it", () => {
    const code = css.replace(/\/\*[\s\S]*?\*\//g, "").trim();
    expect(code.startsWith("@layer diagram {")).toBe(true);
    expect(code.endsWith("}")).toBe(true);
  });
});
