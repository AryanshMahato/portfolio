import Link from "next/link";
import type { ReactNode } from "react";
import { prefetchable } from "@/lib/routes";

/** A link styled as a button. `download` renders a plain anchor so the browser saves the file. */
export function Button({
  href,
  variant = "ghost",
  download = false,
  track,
  children,
}: {
  href: string;
  variant?: "primary" | "ghost";
  download?: boolean;
  /** Analytics attributes from trackAttrs, passed straight through. */
  track?: Record<string, string>;
  children: ReactNode;
}) {
  const style =
    variant === "primary"
      ? "border-accent bg-accent text-on-accent"
      : "border-line-2 bg-panel text-fg";
  const className = `inline-flex items-center gap-2.5 whitespace-nowrap border px-[18px] py-3 font-mono text-sm font-medium transition-transform hover:-translate-y-0.5 sm:px-[22px] sm:py-3.5 sm:text-[15px] ${style}`;
  if (download)
    return (
      <a href={href} download className={className} {...track}>
        {children}
      </a>
    );
  return (
    <Link
      href={href}
      prefetch={prefetchable(href) ? undefined : false}
      className={className}
      {...track}
    >
      {children}
    </Link>
  );
}
