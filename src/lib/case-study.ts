import type { CaseStudy } from "@/content";

const YEAR_MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

function blank(text: string): boolean {
  return text.trim() === "";
}

function countProblem(
  name: string,
  count: number,
  min: number,
  max: number,
): string[] {
  return count < min || count > max
    ? [`${name}: expected ${min}–${max}, got ${count}`]
    : [];
}

/** Returns every problem with a case study; an empty array means it is complete and valid. */
export function caseStudyProblems(cs: CaseStudy): string[] {
  const problems: string[] = [];

  const { start, end } = cs.period;
  if (!YEAR_MONTH.test(start))
    problems.push(`period.start malformed: ${start}`);
  if (end !== null) {
    if (!YEAR_MONTH.test(end)) problems.push(`period.end malformed: ${end}`);
    else if (end < start) problems.push(`period.end ${end} is before ${start}`);
  }

  if (blank(cs.role)) problems.push("role is empty");
  if (blank(cs.problem)) problems.push("problem is empty");
  problems.push(...countProblem("metrics", cs.metrics.length, 2, 4));
  problems.push(...countProblem("hardParts", cs.hardParts.length, 3, 4));
  if (cs.myPart.length === 0 || cs.myPart.some(blank))
    problems.push("myPart needs at least one non-empty entry");
  if (cs.outcome.length === 0 || cs.outcome.some(blank))
    problems.push("outcome needs at least one non-empty entry");
  cs.metrics.forEach((m, i) => {
    if (blank(m.value) || blank(m.label))
      problems.push(`metrics[${i}] has an empty value or label`);
  });
  cs.hardParts.forEach((h, i) => {
    if (blank(h.title) || blank(h.detail))
      problems.push(`hardParts[${i}] has an empty title or detail`);
  });

  // The diagram itself is checked by the diagram parser (src/lib/diagrams.test.ts).
  if (blank(cs.diagram)) problems.push("diagram name is empty");

  return problems;
}
