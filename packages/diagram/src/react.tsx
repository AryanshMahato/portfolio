import type { Rendered } from "./compile";

/** Server-renderable wrapper: the diagram's markup inside its `dg-root` container. */
export function DiagramView({
  rendered,
  className,
}: {
  rendered: Rendered;
  className?: string;
}) {
  return (
    <div
      className={className ? `dg-root ${className}` : "dg-root"}
      data-dg={rendered.id}
      // biome-ignore lint/security/noDangerouslySetInnerHtml: engine output, every text value is escaped in render.ts
      dangerouslySetInnerHTML={{ __html: rendered.html }}
    />
  );
}
