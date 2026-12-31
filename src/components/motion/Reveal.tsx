import { animate, stagger } from "motion";
import { onceInView } from "./once";

function clearInline(el: HTMLElement) {
  el.style.removeProperty("opacity");
  el.style.removeProperty("transform");
  el.style.removeProperty("will-change");
  if (el.getAttribute("style") === "") el.removeAttribute("style");
}

// Elements that were already visible and final when the current mount began.
let alreadyShown = new WeakSet<Element>();

/**
 * True when `el` was visible before this mount: the CSS failsafe showed it (a slow chunk) or an
 * earlier mount revealed it (a cached route shown again). Either way it is final.
 */
export function shownBeforeMount(el: Element): boolean {
  return alreadyShown.has(el);
}

/**
 * Fades and lifts `[data-reveal]` elements in `scope` into view, staggered per parent, once per
 * element for the life of the document. `data-revealed` marks an element whose entrance has
 * started (or that the 1.5s CSS failsafe already showed); it is never removed and lifts the CSS
 * pre-hide, so returning to a cached route never replays or re-hides anything.
 */
export function reveal(scope: ParentNode): () => void {
  const root = document.documentElement;
  const all = [...scope.querySelectorAll<HTMLElement>("[data-reveal]")];
  // Read before `data-reveal-ready` lifts the CSS pre-hide: until then a non-zero opacity on an
  // element without `data-revealed` can only come from the failsafe. Fresh DOM restarts it at 0.
  alreadyShown = new WeakSet(
    all.filter(
      (el) =>
        el.dataset.revealed !== undefined ||
        getComputedStyle(el).opacity !== "0",
    ),
  );
  for (const el of all) {
    if (!alreadyShown.has(el)) continue;
    el.dataset.revealed = "";
    // Final already: drop any inline style a torn-down earlier mount may have left behind.
    clearInline(el);
  }
  const els = all.filter((el) => !alreadyShown.has(el));
  const stops: (() => void)[] = [];
  const running: { cancel: () => void }[] = [];

  let disposed = false;
  const teardown = () => {
    disposed = true;
    for (const stop of stops.splice(0)) stop();
    // Cancel, not stop: stop() commits the current value through a render scheduled for the
    // next frame, which would land after the clear below and leave an inline style behind.
    for (const c of running.splice(0)) c.cancel();
    for (const el of els) clearInline(el);
    delete root.dataset.revealReady;
  };

  try {
    // Siblings that enter view in the same frame stagger by 60ms each.
    const pending = new Map<Element, HTMLElement[]>();
    let queued = false;
    const flush = () => {
      if (disposed) return;
      queued = false;
      for (const group of pending.values()) {
        const s = stagger(0.06);
        group.forEach((el, i) => {
          try {
            const controls = animate(
              el,
              { opacity: [0, 1], transform: ["translateY(16px)", "none"] },
              {
                duration: 0.6,
                delay: s(i, group.length),
                ease: [0.22, 1, 0.36, 1],
              },
            );
            running.push(controls);
            // Motion commits its final style just after `finished` resolves, so clear a frame later.
            const settle = () =>
              requestAnimationFrame(() => {
                if (!disposed) clearInline(el);
              });
            controls.finished.then(settle).catch(() => clearInline(el));
          } catch {
            clearInline(el);
          }
        });
      }
      pending.clear();
    };

    for (const el of els) {
      stops.push(
        onceInView(
          el,
          () => {
            el.dataset.revealed = "";
            const parent = el.parentElement ?? document.body;
            const group = pending.get(parent) ?? [];
            group.push(el);
            pending.set(parent, group);
            if (!queued) {
              queued = true;
              requestAnimationFrame(flush);
            }
          },
          0.15,
        ),
      );
    }

    // Hide only after every observer is registered, so a failure above never strands content.
    root.dataset.revealReady = "";
    for (const el of els) {
      el.style.opacity = "0";
      el.style.transform = "translateY(16px)";
      el.style.willChange = "opacity, transform";
    }
  } catch (e) {
    teardown();
    throw e;
  }

  return teardown;
}
