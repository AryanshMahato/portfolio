import type { Metadata } from "next";
import { MotionRoot } from "@/components/motion/MotionRoot";
import { ResumeDownloads } from "@/components/resume/ResumeDownloads";
import { JsonLd } from "@/components/seo/JsonLd";
import { Label } from "@/components/ui/Label";
import { Panel } from "@/components/ui/Panel";
import { resumes, resumesPage } from "@/content";
import { pageMetadata } from "@/lib/metadata";
import { resumeLead } from "@/lib/resume";
import { breadcrumbs } from "@/lib/structured-data";

export const metadata: Metadata = pageMetadata({
  title: resumesPage.metaTitle,
  description: resumesPage.metaDescription,
  path: "/resumes",
});

export default function ResumesPage() {
  const ordered = [...resumes].sort(
    (a, b) => Number(Boolean(b.default)) - Number(Boolean(a.default)),
  );
  return (
    <main>
      <JsonLd
        data={breadcrumbs([{ name: resumesPage.title, path: "/resumes" }])}
      />
      <section className="py-[clamp(56px,7vw,112px)]">
        <div className="wrap" data-reveal>
          <Label>{resumesPage.eyebrow}</Label>
          <h1 className="mt-2.5 font-display text-[clamp(36px,4vw,68px)] font-bold leading-none tracking-[-0.035em]">
            {resumesPage.title}
          </h1>
          <p className="mt-4 max-w-[620px] text-muted">{resumesPage.intro}</p>
          <ul className="mt-10 grid gap-4 md:grid-cols-2">
            {ordered.map((v) => (
              <li
                key={v.id}
                className={v.default ? "md:col-span-2" : undefined}
              >
                <Panel
                  className="flex h-full flex-col gap-4 p-6"
                  data-resume={v.id}
                >
                  <div>
                    {v.default ? (
                      <Label>{resumesPage.defaultBadge}</Label>
                    ) : null}
                    <h2 className="mt-1 font-display text-2xl font-bold tracking-[-0.02em]">
                      {v.label}
                    </h2>
                    <p className="mt-1 font-mono text-[13px] text-muted">
                      {v.title}
                    </p>
                  </div>
                  <p className="text-muted">{resumeLead(v)}</p>
                  <div className="mt-auto">
                    <ResumeDownloads v={v} view />
                  </div>
                </Panel>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <MotionRoot />
    </main>
  );
}
