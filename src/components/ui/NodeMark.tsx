import type { ReactNode } from "react";

/** The Signal "node": accent box with four corner handles and an optional mono tag. */
export function NodeMark({
  children,
  tag,
}: {
  children: ReactNode;
  tag?: string;
}) {
  return (
    <span
      data-tag={tag}
      className="node-tag handles relative mt-[0.1em] inline-block border-[1.5px] border-accent px-[0.14em] text-accent"
    >
      <span className="h" aria-hidden="true" />
      <span className="h" aria-hidden="true" />
      <span className="h" aria-hidden="true" />
      <span className="h" aria-hidden="true" />

      {children}
    </span>
  );
}
