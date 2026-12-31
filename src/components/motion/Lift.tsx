import { animate, hover } from "motion";

const LIFT = -3;

function clear(el: HTMLElement) {
  el.style.removeProperty("transform");
  delete el.dataset.lifted;
}

/** Raises `[data-lift]` elements 3px on hover; the accent border follows `data-lifted`. */
export function lift(scope: ParentNode): () => void {
  const els = [...scope.querySelectorAll<HTMLElement>("[data-lift]")];
  const running = new Set<{ cancel: () => void }>();
  // Latest run per element: only its completion may clear, so a stale leave never undoes a re-entered hover.
  const latest = new WeakMap<HTMLElement, number>();
  let generation = 0;
  let disposed = false;

  const run = (el: HTMLElement, y: number, done?: () => void) => {
    const id = ++generation;
    latest.set(el, id);
    const controls = animate(
      el,
      { transform: `translateY(${y}px)` },
      { duration: 0.2, ease: "easeOut" },
    );
    running.add(controls);
    controls.finished
      // Motion commits its final style just after `finished` resolves, so act a frame later.
      .then(() =>
        requestAnimationFrame(() => {
          if (!disposed && latest.get(el) === id) done?.();
        }),
      )
      .catch(() => {})
      .finally(() => running.delete(controls));
  };

  const stopHover = hover(els, (el) => {
    const target = el as HTMLElement;
    target.dataset.lifted = "";
    run(target, LIFT);
    return () => {
      delete target.dataset.lifted;
      run(target, 0, () => clear(target));
    };
  });

  return () => {
    disposed = true;
    stopHover();
    // Cancel, not stop: stop() commits the current value through a render scheduled for the
    // next frame, which would land after the clear below and leave an inline style behind.
    for (const c of running) c.cancel();
    running.clear();
    for (const el of els) clear(el);
  };
}
