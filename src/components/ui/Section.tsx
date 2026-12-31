import type { ReactNode } from "react";
import { Label } from "./Label";

export function Section({
  id,
  eyebrow,
  title,
  aside,
  children,
  className = "",
}: {
  id?: string;
  eyebrow: string;
  title: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      className={`scroll-mt-20 py-[clamp(56px,7vw,112px)] ${className}`}
    >
      <div className="wrap">
        <div
          data-reveal
          className="mb-[clamp(28px,3vw,48px)] flex flex-wrap items-end justify-between gap-6"
        >
          <div>
            <Label>{eyebrow}</Label>
            <h2 className="mt-2.5 font-display text-[clamp(36px,4vw,68px)] font-bold leading-none tracking-[-0.035em]">
              {title}
            </h2>
          </div>
          {aside ? (
            <div className="max-w-[560px] text-muted">{aside}</div>
          ) : null}
        </div>
        {children}
      </div>
    </section>
  );
}
