import Link from "next/link";
import { Label } from "@/components/ui/Label";
import { Section } from "@/components/ui/Section";
import { home, projects } from "@/content";
import { MiniDiagram } from "./MiniDiagram";

export function SelectedWork() {
  const featured = home.featured.flatMap((slug) =>
    projects.filter((p) => p.slug === slug),
  );
  return (
    <Section
      id="work"
      eyebrow={home.sections.work.eyebrow}
      title={home.sections.work.title}
      aside={home.sections.work.aside}
    >
      <div className="grid grid-cols-1 gap-[clamp(28px,3vw,48px)]">
        {featured.map((p, i) => {
          const d = p.preview;
          const title =
            p.tier === "flagship" ? (
              <Link href={`/work/${p.slug}`} className="hover:text-accent">
                {p.title}
              </Link>
            ) : (
              p.title
            );
          return (
            <article
              key={p.slug}
              data-reveal
              className="grid grid-cols-1 items-center gap-[clamp(20px,3.5vw,64px)] lg:grid-cols-[1.2fr_1fr]"
            >
              <div
                data-lift
                className={`handles border border-line-2 bg-panel p-4 sm:p-[22px] ${i % 2 ? "lg:order-2" : ""}`}
              >
                <span className="h" aria-hidden="true" />
                <span className="h" aria-hidden="true" />
                <span className="h" aria-hidden="true" />
                <span className="h" aria-hidden="true" />
                <div className="mb-3 flex justify-between gap-3 font-mono text-xs text-faint">
                  <span className="min-w-0 truncate">{`// ${p.slug}.diagram`}</span>
                  <span>live ●</span>
                </div>
                {d ? (
                  <MiniDiagram name={d} id={`${p.slug}-preview`} />
                ) : (
                  <p className="font-mono text-sm text-muted">
                    {p.tech.join(" → ")}
                  </p>
                )}
              </div>
              <div>
                <Label>
                  {[p.org.split(" ")[0], ...(p.focus ?? [])].join(" · ")}
                </Label>
                <h3 className="mt-2.5 mb-3 font-display text-[clamp(28px,2.6vw,44px)] font-bold leading-[1.05] tracking-[-0.03em]">
                  {title}
                </h3>
                <p className="text-muted">{p.summary}</p>
                {p.points ? (
                  <ul className="my-4 grid gap-2 text-[15px] text-muted">
                    {p.points.map((pt) => (
                      <li key={pt}>
                        <span
                          aria-hidden="true"
                          className="font-mono text-accent"
                        >
                          {"→ "}
                        </span>
                        {pt}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
    </Section>
  );
}
