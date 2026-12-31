import Link from "next/link";
import { Chip } from "@/components/ui/Chip";
import type { Project } from "@/content";
import { formatPeriod } from "@/lib/period";

export function CaseStudyHeader({ project: p }: { project: Project }) {
  const cs = p.caseStudy;
  if (!cs) return null;
  const facts = [p.org, formatPeriod(cs.period), cs.role, cs.teamSize].filter(
    (f): f is string => Boolean(f),
  );
  return (
    <div data-reveal>
      <Link
        href="/work"
        className="font-mono text-sm text-accent hover:underline"
      >
        <span aria-hidden="true">←</span> All work
      </Link>
      <h1 className="mt-6 font-display text-[clamp(34px,4vw,64px)] font-bold leading-none tracking-[-0.035em]">
        {p.title}
      </h1>
      <ul className="m-0 mt-5 flex list-none flex-wrap gap-x-5 gap-y-1 p-0 font-mono text-[13px] text-muted">
        {facts.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
      <p className="mt-4 max-w-[640px] text-muted">{p.summary}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        {p.tech.map((t) => (
          <Chip key={t} name={t} />
        ))}
      </div>
    </div>
  );
}
