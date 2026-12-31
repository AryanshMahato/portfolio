import type { Metadata } from "next";
import { MotionRoot } from "@/components/motion/MotionRoot";
import { JsonLd } from "@/components/seo/JsonLd";
import { Label } from "@/components/ui/Label";
import { FlagshipCard } from "@/components/work/FlagshipCard";
import { ProjectCard } from "@/components/work/ProjectCard";
import { work } from "@/content";
import { pageMetadata } from "@/lib/metadata";
import { flagships, otherProjects } from "@/lib/projects";
import { breadcrumbs } from "@/lib/structured-data";

export const metadata: Metadata = pageMetadata({
  title: "Work",
  description: work.metaDescription,
  path: "/work",
});

export default function WorkPage() {
  return (
    <main>
      <JsonLd data={breadcrumbs([{ name: "Work", path: "/work" }])} />
      <section className="py-[clamp(56px,7vw,112px)]">
        <div className="wrap">
          <div data-reveal className="mb-[clamp(28px,3vw,48px)]">
            <Label>{work.eyebrow}</Label>
            <h1 className="mt-2.5 font-display text-[clamp(36px,4vw,68px)] font-bold leading-none tracking-[-0.035em]">
              {work.title}
            </h1>
            <p className="mt-4 max-w-[560px] text-muted">{work.intro}</p>
          </div>
          <section aria-labelledby="work-flagships">
            <h2
              id="work-flagships"
              data-reveal
              className="mb-[clamp(16px,2vw,24px)] font-display text-[clamp(22px,2vw,30px)] font-bold tracking-[-0.03em]"
            >
              {work.flagshipsTitle}
            </h2>
            <div className="grid grid-cols-1 gap-[clamp(20px,2.5vw,32px)] md:grid-cols-2">
              {flagships().map((p) => (
                <FlagshipCard key={p.slug} project={p} />
              ))}
            </div>
          </section>
          <section
            aria-labelledby="work-others"
            className="mt-[clamp(40px,5vw,72px)]"
          >
            <h2
              id="work-others"
              data-reveal
              className="mb-[clamp(16px,2vw,24px)] font-display text-[clamp(22px,2vw,30px)] font-bold tracking-[-0.03em]"
            >
              {work.othersTitle}
            </h2>
            <div className="grid grid-cols-1 gap-[clamp(20px,2.5vw,32px)] md:grid-cols-2">
              {otherProjects().map((p) => (
                <ProjectCard key={p.slug} project={p} />
              ))}
            </div>
          </section>
        </div>
      </section>
      <MotionRoot />
    </main>
  );
}
