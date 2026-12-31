import Link from "next/link";
import type { ReactNode } from "react";
import { ArchitectureDiagram } from "@/components/diagram/ArchitectureDiagram";
import { Label } from "@/components/ui/Label";
import type { Project } from "@/content";

function Section({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="mt-[clamp(40px,5vw,80px)]">
      <div data-reveal>
        <Label>{`// ${label.toLowerCase()}`}</Label>
        <h2 className="mt-2 font-display text-[clamp(26px,2.6vw,40px)] font-bold leading-tight tracking-[-0.03em]">
          {label}
        </h2>
      </div>
      <div className="mt-5 max-w-[760px] text-[17px] leading-relaxed text-muted">
        {children}
      </div>
    </section>
  );
}

export function CaseStudyBody({
  project: p,
  next,
}: {
  project: Project;
  next?: Project;
}) {
  const cs = p.caseStudy;
  if (!cs) return null;
  return (
    <>
      <Section label="The problem">
        <p className="m-0">{cs.problem}</p>
      </Section>
      <section className="mt-[clamp(40px,5vw,80px)]">
        <div data-reveal>
          <Label>{"// architecture"}</Label>
          <h2 className="mt-2 mb-6 font-display text-[clamp(26px,2.6vw,40px)] font-bold leading-tight tracking-[-0.03em]">
            Architecture
          </h2>
        </div>
        <ArchitectureDiagram name={cs.diagram} id={p.slug} />
      </section>
      <Section label="My part">
        <ul className="m-0 flex list-disc flex-col gap-2 pl-5">
          {cs.myPart.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      </Section>
      <Section label="Hard parts">
        <ol className="m-0 flex list-decimal flex-col gap-5 pl-5">
          {cs.hardParts.map((h) => (
            <li key={h.title}>
              <strong className="font-semibold text-fg">{h.title}</strong>
              <p className="m-0 mt-1">{h.detail}</p>
            </li>
          ))}
        </ol>
      </Section>
      <Section label="Outcome">
        <ul className="m-0 flex list-disc flex-col gap-2 pl-5">
          {cs.outcome.map((o) => (
            <li key={o}>{o}</li>
          ))}
        </ul>
      </Section>
      {cs.learnings ? (
        <Section label="What I learned">
          <p className="m-0">{cs.learnings}</p>
        </Section>
      ) : null}
      {next ? (
        <div
          data-reveal
          className="mt-[clamp(48px,6vw,96px)] border-t border-line-2 pt-8"
        >
          <Link
            href={`/work/${next.slug}`}
            className="font-display text-[clamp(22px,2.2vw,32px)] font-bold tracking-[-0.03em] hover:text-accent"
          >
            Next: {next.title} <span aria-hidden="true">→</span>
          </Link>
        </div>
      ) : null}
    </>
  );
}
