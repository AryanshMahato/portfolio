import { animate, inView } from "motion";
import { createAutoplay } from "@/lib/autoplay";

const INTERVAL_MS = 3500;
const EASE = [0.22, 1, 0.36, 1] as const;

// A pick ends autoplay for the rest of the visit, across client-route remounts.
let userHasPicked = false;

/**
 * Rich-tier process pipeline: fill line (scaleX) and a packet dot (CSS pseudo-element driven by --packet-x) glide to the active step,
 * the detail panels cross-fade, and autoplay advances from the current step while the section
 * is in view until the user picks a step (even one picked before this chunk loaded, which the
 * stepper records as `data-picked`). React still owns which step is active (`data-step`).
 */
export function pipelineAnimator(scope: ParentNode): (() => void) | undefined {
  const pipe = scope.querySelector<HTMLElement>("#pipeline");
  const fill = pipe?.querySelector<HTMLElement>("[data-pipeline-fill]");
  const track = pipe?.querySelector<HTMLElement>("[data-pipeline-track]");
  if (!pipe || !fill || !track) return undefined;
  const buttons = [...pipe.querySelectorAll<HTMLElement>("button")];
  const panels = [
    ...pipe.querySelectorAll<HTMLElement>("[data-pipeline-detail]"),
  ];
  const last = buttons.length - 1;
  if (last < 1) return undefined;

  const running = new Set<{ stop: () => void; cancel: () => void }>();
  // The packet is a CSS variable (a JS-driven animation): cancelling it would re-render its start.
  let packet: { stop: () => void } | undefined;
  const stepOf = () => Number(pipe.dataset.step ?? 0);
  let disposed = false;
  let shown = stepOf();

  const packetX = (i: number) => {
    const t = track.getBoundingClientRect();
    const b = buttons[i].getBoundingClientRect();
    return b.left + b.width / 2 - t.left - 3.5;
  };
  const place = (i: number) => {
    fill.style.transform = `scaleX(${i / last})`;
    track.style.setProperty("--packet-x", `${packetX(i)}px`);
  };
  const clearPanel = (el: HTMLElement) => el.style.removeProperty("opacity");

  const glide = (el: HTMLElement, transform: string) => {
    const c = animate(el, { transform }, { duration: 0.5, ease: EASE });
    running.add(c);
    c.finished.catch(() => {}).finally(() => running.delete(c));
  };

  const onStep = () => {
    const i = stepOf();
    if (i === shown) return;
    shown = i;
    for (const c of running) c.stop();
    running.clear();
    try {
      glide(fill, `scaleX(${i / last})`);
      const x = animate(
        track,
        { "--packet-x": `${packetX(i)}px` },
        { duration: 0.5, ease: EASE },
      );
      packet = x;
      running.add(x);
      x.finished.catch(() => {}).finally(() => running.delete(x));
      for (const el of panels) {
        const c = animate(
          el,
          { opacity: [0.2, 1] },
          { duration: 0.35, ease: "easeOut" },
        );
        running.add(c);
        c.finished.catch(() => {}).finally(() => running.delete(c));
      }
    } catch {
      place(i);
      for (const el of panels) clearPanel(el);
    }
  };

  pipe.dataset.pipelineRich = "";
  place(shown);

  const observer = new MutationObserver(onStep);
  observer.observe(pipe, { attributes: true, attributeFilter: ["data-step"] });
  const onResize = () => {
    if (!disposed) place(stepOf());
  };
  const resizer = new ResizeObserver(onResize);
  resizer.observe(track);

  // The stepper marks `data-picked` itself, so a pick made before this chunk arrived still counts.
  if (pipe.dataset.picked !== undefined) userHasPicked = true;
  const autoplay = createAutoplay({
    count: buttons.length,
    intervalMs: INTERVAL_MS,
    initial: shown,
    onStep: (i) =>
      pipe.dispatchEvent(
        new CustomEvent("process:set", { detail: { step: i } }),
      ),
  });
  if (userHasPicked) autoplay.userPicked(shown);
  const onUser = (e: Event) => {
    userHasPicked = true;
    const step = (e as CustomEvent<{ step: number }>).detail?.step;
    autoplay.userPicked(typeof step === "number" ? step : stepOf());
  };
  pipe.addEventListener("process:user", onUser);
  // Autoplay pauses while the section is out of view and resumes on re-entry.
  const stopView = inView(pipe, () => {
    autoplay.start();
    return () => autoplay.stop();
  });

  return () => {
    disposed = true;
    stopView();
    autoplay.stop();
    pipe.removeEventListener("process:user", onUser);
    observer.disconnect();
    resizer.disconnect();
    // Cancel, not stop: stop() commits the current value through a render scheduled for the
    // next frame, which would land after the clear below and leave an inline style behind.
    for (const c of running) {
      if (c === packet) c.stop();
      else c.cancel();
    }
    running.clear();
    track.style.removeProperty("--packet-x");
    fill.style.removeProperty("transform");
    for (const el of panels) clearPanel(el);
    delete pipe.dataset.pipelineRich;
  };
}
