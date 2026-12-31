import { Button } from "@/components/ui/Button";
import { Label } from "@/components/ui/Label";
import { NodeMark } from "@/components/ui/NodeMark";
import { home, profile, resumes } from "@/content";
import { trackAttrs } from "@/lib/analytics";
import { splitHeadline } from "@/lib/headline";
import { ProfileCard } from "./ProfileCard";

export function Hero() {
  const h = splitHeadline(profile.headline, home.nodePhrase);
  return (
    <div className="relative grid grid-cols-1 items-center gap-[clamp(32px,5vw,96px)] lg:grid-cols-[1.45fr_1fr]">
      <div>
        <Label>{home.heroEyebrow}</Label>
        <h1 className="mt-[18px] font-display text-[clamp(40px,5.2vw,92px)] font-bold leading-[1.02] tracking-[-0.04em]">
          {h.lead}
          <span className="text-faint">{h.dim}</span>
          <span id="hero-node" data-wire-from className="inline-block">
            <NodeMark tag={home.nodeTag}>{h.node}</NodeMark>
          </span>
          {h.tail}
        </h1>
        <p className="mt-[26px] max-w-[640px] sm:mt-[38px] text-[clamp(16px,1.15vw,19px)] text-muted">
          {profile.subheadline}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button
            href="/contact"
            variant="primary"
            track={trackAttrs("cta-click", { label: "hero-contact" })}
          >
            Get in touch →
          </Button>
          <Button
            href="/resume"
            download
            track={trackAttrs("resume-download", {
              variant: resumes.find((v) => v.default)?.id ?? "",
              format: "pdf",
            })}
          >
            Download résumé ↓
          </Button>
        </div>
      </div>
      <ProfileCard />
      {/* Decorative wire, hidden by CSS until the rich tier lays it out (no text, not focusable). */}
      <svg
        aria-hidden="true"
        focusable="false"
        data-hero-wire
        className="hero-wire"
      >
        <path
          id="hero-wire-path"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeDasharray="4 4"
          opacity="0.5"
        />
        <circle r="3.5" fill="currentColor">
          <animateMotion dur="2.4s" repeatCount="indefinite">
            <mpath href="#hero-wire-path" />
          </animateMotion>
        </circle>
      </svg>
    </div>
  );
}
