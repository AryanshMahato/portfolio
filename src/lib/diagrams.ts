import { readFileSync } from "node:fs";
import { join } from "node:path";
import { type Rendered, renderDiagram } from "@aryansh/diagram";
import config from "../../diagram.config";

/** Diagram sources live in src/content/diagrams/<name>.diagram. */
export function readDiagramSource(name: string): string {
  return readFileSync(
    join(process.cwd(), "src", "content", "diagrams", `${name}.diagram`),
    "utf8",
  );
}

/** Renders a diagram, throwing `<name>.diagram:<line>: <message>` on its first error. */
export async function compileDiagram(
  name: string,
  source: string,
  id: string,
): Promise<Rendered> {
  const r = await renderDiagram(source, config, id);
  const err = r.diagnostics.find((d) => d.severity === "error");
  if (err) throw new Error(`${name}.diagram:${err.line}: ${err.message}`);
  return r;
}
