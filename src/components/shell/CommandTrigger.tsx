"use client";

import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { track } from "@/lib/analytics";
import type { CommandItem } from "@/lib/commands";

const CommandMenu = lazy(() => import("./CommandMenu"));

export function CommandTrigger({
  items,
  email,
}: {
  items: CommandItem[];
  email: string;
}) {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  const show = useCallback(() => {
    setLoaded(true);
    setOpen(true);
    track("command-menu");
  }, []);

  const onOpenChange = useCallback((next: boolean) => {
    setOpen(next);
    if (!next) requestAnimationFrame(() => trigger.current?.focus());
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        show();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [show]);

  return (
    <>
      <button
        ref={trigger}
        type="button"
        onClick={show}
        className="inline-flex h-9 items-center border border-line-2 bg-panel px-2.5 font-mono text-xs text-muted hover:text-fg"
      >
        {/* CSS shows one label: ⌘ K under html[data-platform="mac"], Ctrl K otherwise. */}
        <span data-kbd="mac" aria-hidden="true">
          ⌘ K
        </span>
        <span data-kbd="other" aria-hidden="true">
          Ctrl K
        </span>
        <span className="sr-only">Open command menu</span>
      </button>
      {loaded ? (
        <Suspense fallback={null}>
          <CommandMenu
            open={open}
            onOpenChange={onOpenChange}
            items={items}
            email={email}
          />
        </Suspense>
      ) : null}
    </>
  );
}
