import { animate, stagger } from "motion";

const POP_STAGGER = 0.025;

function clear(el: HTMLElement) {
  el.style.removeProperty("transform");
  el.style.removeProperty("opacity");
}

/**
 * FLIP for the daily-drivers chips. Visual positions are captured on the filter click
 * (before React commits), then on the commit surviving chips glide from old to new and
 * new chips pop in staggered. Exiting chips are removed by React.
 */
export function driversAnimator(scope: ParentNode): (() => void) | undefined {
  const drivers = scope.querySelector<HTMLElement>("#drivers");
  if (!drivers) return undefined;

  let before: Map<string, DOMRect> | null = null;
  const running = new Map<
    HTMLElement,
    { stop: () => void; cancel: () => void }
  >();
  const latest = new WeakMap<HTMLElement, number>();
  const frames = new Set<number>();
  let generation = 0;
  let disposed = false;

  const chips = () => [...drivers.querySelectorAll<HTMLElement>("[data-chip]")];

  const run = (
    el: HTMLElement,
    keyframes: Record<string, string[]>,
    delay: number,
    duration: number,
  ) => {
    const id = ++generation;
    latest.set(el, id);
    const controls = animate(el, keyframes, {
      duration,
      delay,
      ease: [0.22, 1, 0.36, 1],
    });
    running.set(el, controls);
    const settle = () => {
      // Motion commits its final style just after `finished` resolves, so clear a frame later.
      const frame = requestAnimationFrame(() => {
        frames.delete(frame);
        if (!disposed && latest.get(el) === id) {
          clear(el);
          running.delete(el);
        }
      });
      frames.add(frame);
    };
    controls.finished.then(settle).catch(() => {});
  };

  const capture = (e: Event) => {
    const t = e.target;
    if (!(t instanceof Element)) return;
    const button = t.closest("button[aria-pressed]");
    // Only this page's filters: a click elsewhere (another cached route, the shell) is ignored.
    if (!button || !scope.contains(button)) return;
    if (!drivers.parentElement?.contains(button)) return;
    before = new Map(
      chips().map((el) => [el.dataset.chip ?? "", el.getBoundingClientRect()]),
    );
  };

  const flip = () => {
    const first = before;
    before = null;
    if (!first || disposed) return;
    const now = chips();
    // Drop in-flight transforms so the measurement is the true layout position.
    for (const el of now) {
      running.get(el)?.stop();
      running.delete(el);
      clear(el);
    }
    const fresh: HTMLElement[] = [];
    const moves: [HTMLElement, number, number][] = [];
    for (const el of now) {
      const old = first.get(el.dataset.chip ?? "");
      if (!old) {
        fresh.push(el);
        continue;
      }
      const last = el.getBoundingClientRect();
      const dx = old.left - last.left;
      const dy = old.top - last.top;
      if (dx !== 0 || dy !== 0) moves.push([el, dx, dy]);
    }
    try {
      for (const [el, dx, dy] of moves) {
        run(el, { transform: [`translate(${dx}px, ${dy}px)`, "none"] }, 0, 0.4);
      }
      const delay = stagger(POP_STAGGER);
      fresh.forEach((el, i) => {
        run(
          el,
          { opacity: ["0", "1"], transform: ["scale(0.85)", "none"] },
          delay(i, fresh.length),
          0.3,
        );
      });
    } catch {
      for (const el of now) clear(el);
    }
  };

  // Capture phase runs before React's root listener, so positions are pre-commit.
  document.addEventListener("click", capture, true);
  const observer = new MutationObserver(flip);
  observer.observe(drivers, { childList: true });

  return () => {
    disposed = true;
    document.removeEventListener("click", capture, true);
    observer.disconnect();
    // Cancel, not stop: stop() commits the current value through a render scheduled for the
    // next frame, which would land after the clear below and leave an inline style behind.
    for (const c of running.values()) c.cancel();
    running.clear();
    for (const f of frames) cancelAnimationFrame(f);
    frames.clear();
    for (const el of chips()) clear(el);
  };
}
