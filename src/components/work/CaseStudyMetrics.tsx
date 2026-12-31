import type { Metric } from "@/content";
import { countsUp } from "@/lib/count";

const COLS: Record<number, string> = {
  2: "grid-cols-2 md:grid-cols-2",
  3: "grid-cols-2 md:grid-cols-3",
  4: "grid-cols-2 md:grid-cols-4",
};

/** Static class strings so Tailwind sees them; dividers sit on the right and top of cells. */
function borders(i: number, n: number): string {
  const mdCols = Math.min(n, 4);
  const phone = [
    i % 2 === 0 && i < n - 1 ? "border-r" : "",
    i >= 2 ? "border-t" : "",
  ];
  const md = [
    i % mdCols !== mdCols - 1 ? "md:border-r" : "md:border-r-0",
    "md:border-t-0",
  ];
  return [...phone, ...md].filter(Boolean).join(" ");
}

export function CaseStudyMetrics({ metrics }: { metrics: Metric[] }) {
  return (
    <dl
      className={`mt-[clamp(32px,4vw,56px)] grid border border-line-2 bg-panel ${COLS[metrics.length] ?? COLS[4]}`}
    >
      {metrics.map((m, i) => (
        <div
          key={m.label}
          data-reveal
          className={`flex flex-col-reverse justify-end border-line-2 px-6 py-[22px] ${borders(i, metrics.length)}`}
        >
          <dt className="mt-1 font-mono text-[11.5px] text-faint sm:text-[12.5px]">
            {m.label}
          </dt>
          <dd
            data-count={countsUp(m.value) ? m.value : undefined}
            className="font-display text-[clamp(26px,2.4vw,42px)] font-semibold tracking-[-0.03em]"
          >
            {m.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
