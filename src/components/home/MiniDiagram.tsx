import { DiagramView } from "@aryansh/diagram/react";
import { DiagramEnhancer } from "@/components/diagram/DiagramEnhancer";
import { getDiagram } from "@/lib/get-diagram";

/** A home-page preview diagram: server-rendered SVG, packets, and hover notes. */
export async function MiniDiagram({ name, id }: { name: string; id: string }) {
  const r = await getDiagram(name, id);
  return (
    <div data-dg-preview className="relative">
      <DiagramView rendered={r} />
      <DiagramEnhancer />
    </div>
  );
}
