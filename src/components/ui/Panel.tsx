import type { ElementType, ReactNode } from "react";

/** Bordered panel. `data-*` attributes (for example `data-lift`) land on the bordered element. */
export function Panel({
  as: Tag = "div",
  className = "",
  children,
  ...data
}: {
  as?: ElementType;
  className?: string;
  children: ReactNode;
  [attr: `data-${string}`]: string | boolean | undefined;
}) {
  return (
    <Tag className={`border border-line-2 bg-panel ${className}`} {...data}>
      {children}
    </Tag>
  );
}
