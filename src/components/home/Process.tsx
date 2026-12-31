"use client";

import { useEffect, useRef, useState } from "react";
import type { ProcessStep } from "@/content";

export function ProcessStepper({ steps }: { steps: ProcessStep[] }) {
  const [cur, setCur] = useState(0);
  // Marks the pipeline once the user has chosen a step, so a rich tier that loads later never autoplays over it.
  const [picked, setPicked] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  // The rich tier (when loaded) drives steps with `process:set`; lite never dispatches it.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const onSet = (e: Event) => {
      const step = (e as CustomEvent<{ step: number }>).detail?.step;
      if (typeof step === "number") setCur(step);
    };
    el.addEventListener("process:set", onSet);
    return () => el.removeEventListener("process:set", onSet);
  }, []);
  const pick = (i: number) => {
    setCur(i);
    setPicked(true);
    root.current?.dispatchEvent(
      new CustomEvent("process:user", { detail: { step: i } }),
    );
  };
  const s = steps[cur];
  const pct = (cur / (steps.length - 1)) * 100;
  return (
    <div
      id="pipeline"
      ref={root}
      data-step={cur}
      data-picked={picked ? "" : undefined}
    >
      {/* --pipe-inset: half a step button, where the track starts and ends (19px, 24px from sm). */}
      <div className="relative mx-auto mb-9 flex max-w-[900px] justify-between [--pipe-inset:19px] sm:[--pipe-inset:24px]">
        <div
          aria-hidden="true"
          data-pipeline-track
          className="absolute top-(--pipe-inset) right-(--pipe-inset) left-(--pipe-inset) h-px bg-line-2"
        />
        <div
          aria-hidden="true"
          data-pipeline-fill
          className="absolute top-(--pipe-inset) left-(--pipe-inset) h-[1.5px] bg-accent transition-[width] duration-500"
          style={{
            width: `calc(${pct / 100} * (100% - 2 * var(--pipe-inset)))`,
          }}
        />
        {steps.map((step, i) => (
          <button
            key={step.title}
            type="button"
            onClick={() => pick(i)}
            aria-current={i === cur ? "step" : undefined}
            aria-label={`0${i + 1} ${step.kicker}`}
            className="group relative z-10 grid justify-items-center gap-2"
          >
            <b
              className={`grid size-[38px] place-items-center border font-mono text-sm font-medium sm:size-12 ${
                i === cur
                  ? "border-accent bg-accent text-on-accent"
                  : i < cur
                    ? "border-accent bg-panel text-accent group-hover:bg-accent/15"
                    : "border-line-2 bg-panel text-muted group-hover:border-accent group-hover:text-accent"
              }`}
            >
              0{i + 1}
            </b>
            <span className="hidden font-mono text-[11px] uppercase tracking-[0.06em] text-faint sm:block">
              {step.kicker}
            </span>
          </button>
        ))}
      </div>
      <div className="mx-auto grid max-w-[1100px] gap-3.5 md:grid-cols-2">
        {/* Announced only after the visitor picks a step, never during autoplay. */}
        <div
          data-pipeline-detail
          aria-live={picked ? "polite" : undefined}
          className="border border-line-2 bg-panel p-[30px]"
        >
          <div className="font-mono text-[13px] text-accent">{`// ${s.kicker}`}</div>
          <h3 className="mt-1.5 mb-2.5 font-display text-[30px] font-bold tracking-[-0.02em]">
            {s.title}
          </h3>
          <p className="text-muted">{s.description}</p>
          <ul className="mt-4 grid gap-2.5 text-muted">
            {s.checklist.map((c) => (
              <li key={c}>
                <span
                  aria-hidden="true"
                  className="font-mono text-[13px] text-accent"
                >
                  {"[✓] "}
                </span>
                {c}
              </li>
            ))}
          </ul>
          <div className="mt-5 border border-accent px-3.5 py-3">
            <div className="font-mono text-[13px] text-accent">outcome</div>
            <b className="font-medium">{s.outcome}</b>
          </div>
        </div>
        <div
          aria-hidden="true"
          data-pipeline-detail
          className="hidden flex-col justify-end border border-line-2 bg-panel p-[30px] md:flex"
        >
          <div className="font-display text-[clamp(80px,8vw,140px)] font-bold leading-none tracking-[-0.05em] text-transparent [-webkit-text-stroke:1.5px_var(--line-2)]">
            0{cur + 1}
          </div>
          <div className="font-display text-[34px] font-semibold tracking-[-0.02em]">
            {s.title}
          </div>
        </div>
      </div>
      <noscript>
        <ol className="mt-6 grid gap-2 text-muted">
          {steps.map((step, i) => (
            <li key={step.title}>
              0{i + 1} {step.title}: {step.description}
            </li>
          ))}
        </ol>
      </noscript>
    </div>
  );
}
