"use client";

import { useEffect, useRef } from "react";
import type { Timezone } from "@/content/types";
import { enhanceTimezone } from "@/lib/timezone-enhance";

/**
 * Turns the timezone tile it sits in (its parent element) into tabs that open on the visitor's
 * region and recomputes the hours for today in the visitor's zone.
 */
export function TimezoneEnhancer({ t }: { t: Timezone }) {
  const marker = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const root = marker.current?.parentElement;
    return root ? enhanceTimezone(root, t) : undefined;
  }, [t]);
  return <span ref={marker} hidden data-tz-enhancer />;
}
