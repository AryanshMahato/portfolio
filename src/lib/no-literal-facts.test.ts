import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Personal facts live in src/content; components must not spell them out.
const FACTS = [
  "aryansh",
  "Aryansh",
  "Mahato",
  "ap-south-1",
  '" IST"',
  ">AM<",
  "\n            AM\n",
];

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? files(join(dir, e.name))
      : e.name.endsWith(".tsx")
        ? [join(dir, e.name)]
        : [],
  );
}

describe("components", () => {
  it("contain no literal personal facts", () => {
    const hits = files("src/components").flatMap((f) => {
      // The workspace package's import path is not a personal fact.
      const src = readFileSync(f, "utf8").replace(
        /"@aryansh\/diagram[^"]*"/g,
        '""',
      );
      return FACTS.filter((fact) => src.includes(fact)).map(
        (fact) => `${f}: ${fact}`,
      );
    });
    expect(hits).toEqual([]);
  });

  it("take section copy and badges from content", () => {
    const hits = files("src/components").flatMap((f) => {
      const src = readFileSync(f, "utf8");
      return [/\saside="/, /eyebrow="/, /=== "Claude"/]
        .filter((re) => re.test(src))
        .map((re) => `${f}: ${re}`);
    });
    expect(hits).toEqual([]);
  });
});
