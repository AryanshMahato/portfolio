import Link from "next/link";
import type { ReactNode } from "react";
import { Label } from "@/components/ui/Label";
import { NewTab } from "@/components/ui/NewTab";
import { networkFor, trackAttrs } from "@/lib/analytics";
import { RESUME_HEADINGS, type ResumeDocument } from "@/lib/resume";

const [SUMMARY, SKILLS, EXPERIENCE, CERTIFICATIONS, PROJECTS, ACHIEVEMENTS] =
  RESUME_HEADINGS;

const titleCase = (h: string) => h.charAt(0) + h.slice(1).toLowerCase();

const linkClass =
  "text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

function Section({
  heading,
  children,
}: {
  heading: string;
  children: ReactNode;
}) {
  return (
    <section className="mt-10 border-t border-line-2 pt-6">
      <h2 className="font-mono text-[13px] font-medium uppercase tracking-[0.08em] text-accent">
        {titleCase(heading)}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function EntryHead({ left, right }: { left: ReactNode; right: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <h3 className="font-semibold text-fg">{left}</h3>
      <span className="font-mono text-[13px] text-muted">{right}</span>
    </div>
  );
}

/** A résumé as HTML, in the site's style. The document never carries the phone number here. */
export function ResumeView({ doc }: { doc: ResumeDocument }) {
  return (
    <article className="max-w-[860px]">
      <header>
        <Label>{doc.title}</Label>
        <h1 className="mt-2.5 font-display text-[clamp(36px,4vw,60px)] font-bold leading-none tracking-[-0.035em]">
          {doc.name}
        </h1>
        <p className="mt-4 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[13px] text-muted">
          <a
            href={`mailto:${doc.contact.email}`}
            className={linkClass}
            {...trackAttrs("email-click", { place: "resume-page" })}
          >
            {doc.contact.email}
          </a>
          <span>{doc.contact.location}</span>
          {doc.contact.links.map((l) => (
            <a
              key={l.url}
              href={l.url}
              target="_blank"
              rel="noreferrer"
              className={linkClass}
              {...trackAttrs("social-click", { network: networkFor(l.url) })}
            >
              {l.label}
              <NewTab />
            </a>
          ))}
        </p>
      </header>

      <Section heading={SUMMARY}>
        <p className="text-muted">{doc.summary}</p>
      </Section>

      <Section heading={SKILLS}>
        <dl className="grid gap-2 text-[15px]">
          {[
            ...doc.skills.map((g) => ({ label: g.group, items: g.items })),
            doc.also,
          ].map((row) => (
            <div key={row.label} className="sm:flex sm:gap-3">
              <dt className="shrink-0 font-semibold text-fg sm:w-44">
                {row.label}
              </dt>
              <dd className="text-muted">{row.items.join(", ")}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section heading={EXPERIENCE}>
        <div className="grid gap-6">
          {doc.experience.map((e) => (
            <div key={`${e.company}-${e.period}`}>
              <EntryHead left={`${e.role}, ${e.company}`} right={e.period} />
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-muted marker:text-line-2">
                {e.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      <Section heading={CERTIFICATIONS}>
        <div className="grid gap-2">
          {doc.certifications.map((c) => (
            <EntryHead
              key={c.name}
              left={`${c.name}, ${c.issuer}`}
              right={String(c.year)}
            />
          ))}
        </div>
      </Section>

      <Section heading={PROJECTS}>
        <div className="grid gap-6">
          {doc.projects.map((p) => (
            <div key={p.title}>
              <EntryHead
                left={
                  <Link
                    href={new URL(p.link.url).pathname}
                    prefetch={false}
                    className={linkClass}
                  >
                    {p.title}
                  </Link>
                }
                right={p.period}
              />
              <p className="mt-1 text-muted">{p.line}</p>
              <p className="mt-1 font-mono text-[13px] text-muted">
                {p.tech.join(", ")}
              </p>
            </div>
          ))}
        </div>
      </Section>

      <Section heading={ACHIEVEMENTS}>
        <ul className="list-disc space-y-1.5 pl-5 text-muted marker:text-line-2">
          {doc.achievements.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      </Section>
    </article>
  );
}
