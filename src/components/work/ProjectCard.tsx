import { Chip } from "@/components/ui/Chip";
import { Label } from "@/components/ui/Label";
import { Panel } from "@/components/ui/Panel";
import type { Project } from "@/content";

export function ProjectCard({ project: p }: { project: Project }) {
  return (
    <Panel
      as="article"
      data-reveal
      data-lift
      className="flex flex-col gap-3 p-5 transition-colors sm:p-6"
    >
      <Label>{p.org}</Label>
      <h3 className="font-display text-xl font-bold tracking-[-0.02em]">
        {p.title}
      </h3>
      <p className="text-muted">{p.summary}</p>
      <div className="flex flex-wrap gap-2">
        {p.tech.map((t) => (
          <Chip key={t} name={t} />
        ))}
      </div>
    </Panel>
  );
}
