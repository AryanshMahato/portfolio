import { describe, expect, it } from "vitest";
import { countsUp, parseCount } from "./count";

describe("parseCount", () => {
  it("parses a number with a suffix", () => {
    expect(parseCount("750M+")).toEqual({
      prefix: "",
      number: 750,
      suffix: "M+",
    });
  });
  it("parses a multiplier", () => {
    expect(parseCount("2×")).toEqual({ prefix: "", number: 2, suffix: "×" });
  });
  it("parses a number followed by words", () => {
    expect(parseCount("7+ yrs")).toEqual({
      prefix: "",
      number: 7,
      suffix: "+ yrs",
    });
  });
  it("returns null when there is no number", () => {
    expect(parseCount("AWS · Claude")).toBeNull();
  });
  it("keeps a prefix", () => {
    expect(parseCount("$12k")).toEqual({
      prefix: "$",
      number: 12,
      suffix: "k",
    });
  });
});

describe("countsUp", () => {
  it("accepts plain numbers with a suffix", () => {
    for (const v of ["750M+", "100%", "99.999%", "21", "2×"]) {
      expect(countsUp(v)).toBe(true);
    }
  });
  it("rejects a prefix", () => {
    expect(countsUp("<100ms")).toBe(false);
    expect(countsUp("$12k")).toBe(false);
  });
  it("rejects transitions", () => {
    expect(countsUp("0 → 1")).toBe(false);
    expect(countsUp("Hours → minutes")).toBe(false);
  });
  it("rejects values without a number", () => {
    expect(countsUp("AWS · Claude")).toBe(false);
  });
});
