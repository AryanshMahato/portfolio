"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { Fragment, useRef } from "react";
import { NAV_LINKS } from "@/lib/commands";
import { prefetchable } from "@/lib/routes";

export function MobileSheet() {
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => ref.current?.close();
  return (
    <>
      <button
        type="button"
        aria-label="Open menu"
        onClick={() => ref.current?.showModal()}
        className="grid size-9 place-items-center border border-line-2 bg-panel text-muted hover:text-fg md:hidden"
      >
        <Menu className="size-4" aria-hidden="true" />
      </button>
      {/* The content fills the dialog, so a click whose target is the dialog itself landed on the
          backdrop. Esc is handled by the dialog natively. */}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: the backdrop click has a keyboard twin, the dialog's native Esc */}
      <dialog
        ref={ref}
        aria-label="Menu"
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
        className="m-0 ml-auto h-dvh max-h-none w-[min(320px,85vw)] border-l border-line-2 bg-panel p-0 text-fg backdrop:bg-black/60"
      >
        <div className="h-full p-6">
          <div className="mb-6 flex items-center justify-between">
            <span className="font-mono text-sm text-accent">{"// menu"}</span>
            <button
              type="button"
              aria-label="Close menu"
              onClick={close}
              className="grid size-9 place-items-center border border-line-2"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
          <nav aria-label="Mobile" className="grid gap-1">
            {/* Spaces keep labels separate words for text readers; flex layout ignores them. */}
            {NAV_LINKS.map((l) => (
              <Fragment key={l.href}>
                {" "}
                <Link
                  href={l.href}
                  prefetch={prefetchable(l.href) ? undefined : false}
                  onClick={close}
                  className="border-b border-line py-3 font-mono text-base text-muted hover:text-fg"
                >
                  {l.label}
                </Link>
              </Fragment>
            ))}
          </nav>
        </div>
      </dialog>
    </>
  );
}
