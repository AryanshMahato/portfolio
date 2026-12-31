import type { YearMonth } from "@/content";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** "2026-02" -> "Feb 2026". Fixed English abbreviations, no Intl dependence. */
export function formatYearMonth(ym: YearMonth): string {
  const [year, month] = ym.split("-");
  return `${MONTHS[Number(month) - 1]} ${year}`;
}

/** "Feb 2026 → Nov 2026"; same month collapses; an open end reads "now". */
export function formatPeriod(p: {
  start: YearMonth;
  end: YearMonth | null;
}): string {
  const start = formatYearMonth(p.start);
  if (p.end === null) return `${start} → now`;
  if (p.end === p.start) return start;
  return `${start} → ${formatYearMonth(p.end)}`;
}
