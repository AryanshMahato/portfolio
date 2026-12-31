"use client";

import { useEffect, useState } from "react";
import { formatClock, msToNextMinute } from "@/lib/clock";

/** Shows `fallback` on the server and before mount, then the live time, updated as each minute starts. */
export function LiveClock({
  tz,
  suffix = "",
  fallback,
}: {
  tz: string;
  suffix?: string;
  fallback: string;
}) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    let id: ReturnType<typeof setTimeout>;
    const tick = () => {
      const t = new Date();
      setNow(t);
      id = setTimeout(tick, msToNextMinute(t));
    };
    tick();
    return () => clearTimeout(id);
  }, []);
  return <>{now ? `${formatClock(now, tz)}${suffix}` : fallback}</>;
}
