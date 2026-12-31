import { describe, expect, it } from "vitest";
import { collectStrings, findEmDashes } from "@/lib/typography";

describe("findEmDashes", () => {
  it("counts em dashes", () => {
    expect(findEmDashes("a \u2014 b \u2014 c")).toBe(2);
  });

  it("ignores hyphens", () => {
    expect(findEmDashes("a - b")).toBe(0);
  });
});

describe("collectStrings", () => {
  it("collects every nested string", () => {
    expect(collectStrings({ a: "x", b: [{ c: "y" }, 3] })).toEqual(["x", "y"]);
  });
});
