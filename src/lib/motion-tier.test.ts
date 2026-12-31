import { describe, expect, it } from "vitest";
import { isRich } from "./motion-tier";

const docWith = (motion?: string) =>
  ({
    documentElement: { dataset: motion ? { motion } : {} },
  }) as unknown as Pick<Document, "documentElement">;

describe("isRich", () => {
  it("is true for the rich tier", () => {
    expect(isRich(docWith("rich"))).toBe(true);
  });
  it("is false for the lite tier", () => {
    expect(isRich(docWith("lite"))).toBe(false);
  });
  it("is false when the tier is missing", () => {
    expect(isRich(docWith())).toBe(false);
  });
});
