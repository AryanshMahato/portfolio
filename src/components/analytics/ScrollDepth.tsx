"use client";

import { useEffect } from "react";
import { depthsReached, track } from "@/lib/analytics";

/**
 * Counts how far down the page a visitor read (50% and 90%, once each per page view), which gives
 * a read on stay time for one-page visits. Passive; stops listening once both have fired.
 */
export function ScrollDepth() {
  useEffect(() => {
    const fired: number[] = [];
    function check() {
      const root = document.documentElement;
      for (const d of depthsReached(
        window.scrollY + window.innerHeight,
        root.scrollHeight,
        fired,
      )) {
        fired.push(d);
        track("scroll-depth", { depth: String(d) });
      }
      if (fired.length === 2) window.removeEventListener("scroll", check);
    }
    window.addEventListener("scroll", check, { passive: true });
    check();
    return () => window.removeEventListener("scroll", check);
  }, []);
  return null;
}
