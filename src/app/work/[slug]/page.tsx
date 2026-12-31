import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ScrollDepth } from "@/components/analytics/ScrollDepth";
import { MotionRoot } from "@/components/motion/MotionRoot";
import { JsonLd } from "@/components/seo/JsonLd";
import { CaseStudyBody } from "@/components/work/CaseStudyBody";
import { CaseStudyHeader } from "@/components/work/CaseStudyHeader";
import { CaseStudyMetrics } from "@/components/work/CaseStudyMetrics";
import { profile } from "@/content";
import { pageMetadata } from "@/lib/metadata";
import { flagships, nextFlagship } from "@/lib/projects";
import { breadcrumbs, caseStudyArticle } from "@/lib/structured-data";

type Params = Promise<{ slug: string }>;

// Reading `params` outside Suspense is deliberate: a Suspense boundary would put the article in a
// hidden streamed chunk that only JavaScript reveals, and every fact must be in the HTML without
// it. Every flagship is prerendered (generateStaticParams), so navigations stay instant anyway.
export const instant = false;

export function generateStaticParams() {
  return flagships().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { slug } = await params;
  const p = flagships().find((f) => f.slug === slug);
  if (!p) notFound();
  return pageMetadata({
    title: p.title,
    description: p.summary,
    path: `/work/${p.slug}`,
    type: "article",
    image: {
      url: `/work/${p.slug}/opengraph-image`,
      alt: `${p.title}, a case study by ${profile.name}`,
    },
  });
}

export default async function CaseStudyPage({ params }: { params: Params }) {
  const { slug } = await params;
  const p = flagships().find((f) => f.slug === slug);
  if (!p?.caseStudy) notFound();
  return (
    <main>
      <JsonLd data={caseStudyArticle(p)} />
      <JsonLd
        data={breadcrumbs([
          { name: "Work", path: "/work" },
          { name: p.title, path: `/work/${p.slug}` },
        ])}
      />
      <article className="py-[clamp(56px,7vw,112px)]">
        <div className="wrap">
          <CaseStudyHeader project={p} />
          <CaseStudyMetrics metrics={p.caseStudy.metrics} />
          <CaseStudyBody project={p} next={nextFlagship(p.slug)} />
        </div>
      </article>
      <ScrollDepth />
      <MotionRoot />
    </main>
  );
}
