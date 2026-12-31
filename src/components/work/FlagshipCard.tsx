import Link from "next/link";
import { Chip } from "@/components/ui/Chip";
import { Label } from "@/components/ui/Label";
import { Panel } from "@/components/ui/Panel";
import type { Project } from "@/content";
import { formatPeriod } from "@/lib/period";

export function FlagshipCard({ project: p }: { project: Project }) {
  const cs = p.caseStudy;
  // No prefetch: each prefetch of /work/<slug> would invoke src/proxy.ts (see prefetchable).
  const href = `/work/${p.slug}`;
  return (
    <Panel
      as="article"
      data-reveal
      data-lift
      className="flex flex-col gap-4 p-5 transition-colors sm:p-7"
    >
      <div>
        <Label>{cs ? `${p.org} · ${formatPeriod(cs.period)}` : p.org}</Label>
        <h3 className="mt-2.5 font-display text-[clamp(26px,2.4vw,38px)] font-bold leading-[1.05] tracking-[-0.03em]">
          <Link href={href} prefetch={false} className="hover:text-accent">
            {p.title}
          </Link>
        </h3>
      </div>
      <p className="text-muted">{p.summary}</p>
      {cs ? (
        <dl className="grid grid-cols-2 gap-4">
          {cs.metrics.slice(0, 2).map((m) => (
            <div key={m.label}>
              <dt className="font-mono text-xs text-faint">{m.label}</dt>
              <dd className="font-display text-2xl font-bold">{m.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {p.tech.map((t) => (
          <Chip key={t} name={t} />
        ))}
      </div>
      <Link
        href={href}
        prefetch={false}
        className="font-mono text-sm text-accent hover:underline"
      >
        Read the case study <span aria-hidden="true">→</span>
      </Link>
    </Panel>
  );
}
