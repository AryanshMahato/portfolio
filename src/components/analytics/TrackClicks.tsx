"use client";

import { useEffect } from "react";
import { eventFromDataset, notrackAction } from "@/lib/analytics";

/**
 * Counts clicks on elements tagged with data-track (see trackAttrs), from one listener on the
 * document. It never cancels or delays the click, so links and downloads behave as usual.
 * Also applies ?notrack=1 / ?notrack=0 for the owner's own browsers. Renders nothing.
 */
export function TrackClicks() {
  useEffect(() => {
    const action = notrackAction(location.search);
    try {
      if (action === "disable") localStorage.setItem("umami.disabled", "1");
      if (action === "enable") localStorage.removeItem("umami.disabled");
    } catch {
      // Storage blocked: nothing to remember.
    }

    function onClick(e: MouseEvent) {
      const el =
        e.target instanceof Element
          ? e.target.closest<HTMLElement>("[data-track]")
          : null;
      const ev = el ? eventFromDataset(el.dataset) : null;
      if (!ev) return;
      try {
        if (ev.props) window.umami?.track(ev.name, ev.props);
        else window.umami?.track(ev.name);
      } catch {
        // Counting must never break the page.
      }
    }
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  return null;
}
