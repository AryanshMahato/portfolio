"use client";

import { useEffect, useRef } from "react";
import { isRich } from "@/lib/motion-tier";

/**
 * Loads the rich motion module on the rich tier and enhances the page it is rendered in.
 *
 * Render it as the last child of a page's `<main>`, never in a layout. React hydrates each
 * route segment (and each Suspense or Activity boundary) separately, and a layout-level
 * effect can run before the page below it has hydrated. A cached rich chunk then mutates
 * server HTML that React has not claimed yet, hydration fails (error #418) and every
 * enhancer ends up bound to detached nodes. As a sibling after the page content, this
 * effect only runs in the commit that hydrated that content. It reruns per route because
 * each page mounts its own instance, and when a cached route becomes visible again.
 *
 * The hidden marker's parent (the page's `<main>`) is the scope enhancers query, so a
 * cached route kept in the DOM (hidden) is never touched by another page's mount.
 */
export function MotionRoot() {
  const marker = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const scope = marker.current?.parentElement;
    if (!scope || !isRich(document)) return;
    let cancelled = false;
    let dispose: (() => void) | undefined;
    import("./rich")
      .then((m) => {
        if (cancelled) return;
        dispose = m.mount(scope);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, []);
  return <span ref={marker} hidden data-motion-root />;
}
