import type { ReactNode } from "react";

export function Label({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`font-mono text-[13px] font-medium tracking-[0.03em] text-accent ${className}`}
    >
      {children}
    </div>
  );
}
