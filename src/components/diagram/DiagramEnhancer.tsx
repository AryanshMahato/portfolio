"use client";

import { enhance } from "@aryansh/diagram/enhance";
import { useEffect, useRef } from "react";

/**
 * Adds hover, focus and tap notes, highlighting and story steps to the diagram figure it sits in
 * (its parent element). Runs on every device; the cleanup restores the server markup, so a
 * cached route that becomes visible again starts clean.
 */
export function DiagramEnhancer() {
  const marker = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const root = marker.current?.parentElement;
    return root ? enhance(root) : undefined;
  }, []);
  return <span ref={marker} hidden data-dg-enhancer />;
}
