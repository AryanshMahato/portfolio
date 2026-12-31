import { cacheLife } from "next/cache";
import { compileDiagram, readDiagramSource } from "@/lib/diagrams";

/** A rendered diagram, laid out once at build time (ELK never reaches the browser). */
export async function getDiagram(name: string, id: string) {
  "use cache";
  cacheLife("max");
  return compileDiagram(name, readDiagramSource(name), id);
}
