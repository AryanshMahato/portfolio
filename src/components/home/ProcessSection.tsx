import { Section } from "@/components/ui/Section";
import { home, process } from "@/content";
import { ProcessStepper } from "./Process";

export function ProcessSection() {
  return (
    <Section
      id="process"
      eyebrow={home.sections.process.eyebrow}
      title={home.sections.process.title}
      aside={home.sections.process.aside}
      className="border-y border-line-2 bg-panel/55"
    >
      <ProcessStepper steps={process} />
    </Section>
  );
}
