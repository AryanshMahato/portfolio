// Reads a portfolio diagram the way the site does, for e2e assertions.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe } from "../../packages/diagram/src/describe";
import { parse } from "../../packages/diagram/src/parse";

export function diagramFacts(name: string) {
  const source = readFileSync(
    join(process.cwd(), "src/content/diagrams", `${name}.diagram`),
    "utf8",
  );
  return describe(parse(source).model);
}
