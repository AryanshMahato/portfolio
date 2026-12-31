import { Button } from "@/components/ui/Button";
import { Label } from "@/components/ui/Label";
import { NodeMark } from "@/components/ui/NodeMark";
import { home } from "@/content";
import { trackAttrs } from "@/lib/analytics";

export function ClosingBand() {
  const c = home.closing;
  return (
    <section className="border-t border-line-2 px-6 py-[clamp(56px,7vw,110px)] text-center">
      <div className="wrap">
        <Label>{c.eyebrow}</Label>
        <h2 className="mt-3.5 font-display text-[clamp(40px,5vw,84px)] font-bold leading-none tracking-[-0.04em]">
          {c.before}
          <NodeMark>{c.node}</NodeMark>
          {c.after}
        </h2>
        <p className="mx-auto mt-4 mb-[30px] max-w-[560px] text-muted">
          {c.body}
        </p>
        <Button
          href="/contact"
          variant="primary"
          track={trackAttrs("cta-click", { label: "closing-contact" })}
        >
          Get in touch →
        </Button>
      </div>
    </section>
  );
}
