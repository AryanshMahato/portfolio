import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MotionRoot } from "@/components/motion/MotionRoot";
import { ResumeDownloads } from "@/components/resume/ResumeDownloads";
import { ResumeView } from "@/components/resume/ResumeView";
import { JsonLd } from "@/components/seo/JsonLd";
import { resumes, resumesPage } from "@/content";
import { pageMetadata } from "@/lib/metadata";
import { resolveResume, resumeLead, resumeVariant } from "@/lib/resume";
import { breadcrumbs } from "@/lib/structured-data";

type Params = Promise<{ id: string }>;

// Same as /work/[slug]: params are read outside Suspense so every fact is in the HTML without
// JavaScript; every variant is prerendered and src/proxy.ts answers unknown ids with a 404.
export const instant = false;

export function generateStaticParams() {
  return resumes.map((v) => ({ id: v.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { id } = await params;
  const v = resumeVariant(id);
  if (!v) notFound();
  return pageMetadata({
    title: `${v.label} résumé`,
    description: resumeLead(v),
    path: `/resumes/${v.id}`,
  });
}

export default async function ResumePage({ params }: { params: Params }) {
  const { id } = await params;
  const v = resumeVariant(id);
  if (!v) notFound();
  return (
    <main>
      <JsonLd
        data={breadcrumbs([
          { name: resumesPage.title, path: "/resumes" },
          { name: `${v.label} résumé`, path: `/resumes/${v.id}` },
        ])}
      />
      <section className="py-[clamp(56px,7vw,112px)]">
        <div className="wrap" data-reveal>
          <div className="mb-10">
            <ResumeDownloads v={v} />
          </div>
          <ResumeView doc={resolveResume(v.id, { includePhone: false })} />
        </div>
      </section>
      <MotionRoot />
    </main>
  );
}
