import { stageCss } from "@aryansh/diagram";
import { DiagramView } from "@aryansh/diagram/react";
import { getDiagram } from "@/lib/get-diagram";
import { DiagramEnhancer } from "./DiagramEnhancer";

/**
 * A case-study diagram: both layouts (the wide one shows only where its labels stay at 11px or
 * more), the story steps and the components list, all server-rendered. The steps sit beside a
 * sticky diagram only when the wide layout still fits next to them; otherwise below it.
 */
export async function ArchitectureDiagram({
  name,
  id,
}: {
  name: string;
  id: string;
}) {
  const r = await getDiagram(name, id);
  const { nodes, steps, stepMode } = r.description;
  const beside = stageCss(r.id, r.switchWidth, stepMode);
  return (
    <figure
      data-diagram={r.id}
      className="relative m-0 flex flex-col gap-8 [container-type:inline-size]"
    >
      {steps.length > 0 && <style>{beside}</style>}
      <div className="dg-stage flex flex-col gap-6">
        <div data-dg-sticky className="min-w-0">
          <DiagramView rendered={r} />
        </div>
        {steps.length > 0 && (
          <ol
            data-dg-steps-list
            data-mode={stepMode}
            className="m-0 flex list-none flex-col gap-3 p-0"
          >
            {steps.map((s, i) => (
              <li
                key={s.title}
                data-dg-step
                data-dg-ids={s.ids.join(",")}
                className="rounded-[10px] border border-line-2 bg-panel-2 p-3 text-[14px] text-fg transition-colors"
              >
                <span className="font-semibold">{`${i + 1}. ${s.title}`}</span>
                <span className="mt-1 block text-[13px] text-muted">
                  {s.labels.join(", ")}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
      <ul
        data-diagram-components
        className="m-0 grid list-none gap-3 p-0 min-[720px]:grid-cols-2"
      >
        {nodes.map((n) => (
          <li
            key={n.id}
            data-component={n.id}
            className="rounded-[10px] border border-line-2 bg-panel-2 p-3 text-[14px]"
          >
            <span className="font-semibold text-fg">{n.label}</span>
            {n.hover && <p className="mt-1 mb-0 text-muted">{n.hover}</p>}
            {n.out.length > 0 && (
              <ul className="m-0 mt-2 flex list-none flex-col gap-1 p-0 font-mono text-[12px] text-fg">
                {/* Index keys: two edges may share an end and a label. */}
                {n.out.map((o, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: the list is static and may hold duplicates
                  <li key={i}>
                    {`${o.undirected ? "–" : "→"} ${o.to}${o.label ? `: ${o.label}` : ""}`}
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
      <DiagramEnhancer />
    </figure>
  );
}
