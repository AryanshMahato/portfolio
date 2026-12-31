"use client";

import { type ReactNode, useState } from "react";
import type { DriverTab } from "@/lib/stats";

export function DailyDrivers({
  tabs,
  chips,
}: {
  tabs: Record<DriverTab, string[]>;
  chips: Record<string, ReactNode>;
}) {
  const [tab, setTab] = useState<DriverTab>("all");
  const [changed, setChanged] = useState(false);
  const keys = Object.keys(tabs) as DriverTab[];
  return (
    <>
      {/* The filter comes first so keyboard users reach it before the chip links. */}
      <fieldset
        data-drivers-filter
        className="mb-4 flex flex-wrap gap-4 border-0 p-0"
      >
        <legend className="sr-only">Filter skills</legend>
        {keys.map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={k === tab}
            onClick={() => {
              setTab(k);
              setChanged(true);
            }}
            className={`font-mono text-[11.5px] uppercase tracking-[0.12em] ${k === tab ? "text-fg before:text-accent before:content-['■_']" : "text-faint hover:text-accent"}`}
          >
            {k}
          </button>
        ))}
      </fieldset>
      {/* Says what the filter now shows; empty until the visitor uses it. */}
      <output data-drivers-status className="sr-only">
        {changed ? `${tabs[tab].length} ${tab} skills` : ""}
      </output>
      <div id="drivers" data-tab={tab} className="flex flex-wrap gap-1.5">
        {tabs[tab].map((name) => (
          <span key={name} data-chip={name}>
            {chips[name]}
          </span>
        ))}
      </div>
    </>
  );
}
