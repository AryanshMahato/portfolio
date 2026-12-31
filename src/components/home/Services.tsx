import {
  Activity,
  Braces,
  Cloud,
  GitPullRequest,
  type LucideIcon,
  Sparkles,
  Users,
} from "lucide-react";
import Link from "next/link";
import { Section } from "@/components/ui/Section";
import { home, type ServiceIcon, services } from "@/content";
import { prefetchable } from "@/lib/routes";

const ICONS: Record<ServiceIcon, LucideIcon> = {
  code: Braces,
  lead: Users,
  cloud: Cloud,
  review: GitPullRequest,
  scale: Activity,
  ai: Sparkles,
};

const card = "border border-line-2 bg-panel p-[26px]";

export function Services() {
  return (
    <Section
      id="services"
      eyebrow={home.sections.services.eyebrow}
      title={home.sections.services.title}
      aside={home.sections.services.aside}
    >
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((s) => {
          const Icon = ICONS[s.icon];
          const body = (
            <>
              <div className="grid size-[42px] place-items-center border-[1.5px] border-accent text-accent">
                <Icon className="size-5" aria-hidden="true" />
              </div>
              <h3 className="mt-[18px] mb-1.5 font-display text-[19px] font-semibold">
                {s.title}
              </h3>
              <p className="text-[15px] text-muted">{s.description}</p>
            </>
          );
          // Only a card with somewhere to go looks clickable.
          return s.href ? (
            <Link
              key={s.title}
              href={s.href}
              prefetch={prefetchable(s.href) ? undefined : false}
              data-lift
              data-reveal
              className={`${card} block transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent`}
            >
              {body}
            </Link>
          ) : (
            <div key={s.title} data-reveal className={card}>
              {body}
            </div>
          );
        })}
      </div>
    </Section>
  );
}
