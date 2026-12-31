"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment } from "react";
import { NAV_LINKS } from "@/lib/commands";
import { prefetchable } from "@/lib/routes";

export function NavLinks() {
  const path = usePathname();
  return (
    <div className="hidden gap-1 md:flex">
      {NAV_LINKS.map((l, i) => {
        const current = path === l.href;
        // The space keeps labels separate words for text readers; flex layout ignores it.
        return (
          <Fragment key={l.href}>
            {i > 0 ? " " : null}
            <Link
              href={l.href}
              prefetch={prefetchable(l.href) ? undefined : false}
              aria-current={current ? "page" : undefined}
              className={`px-3 py-2 font-mono text-sm ${current ? "text-fg before:text-accent before:content-['▸_']" : "text-muted hover:text-fg"}`}
            >
              {l.label}
            </Link>
          </Fragment>
        );
      })}
    </div>
  );
}
