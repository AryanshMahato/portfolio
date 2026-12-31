import { animate } from "motion";
import { parseCount } from "@/lib/count";
import { onceInView } from "./once";
import { shownBeforeMount } from "./Reveal";

function format(n: number, decimals: number): string {
  return decimals > 0 ? n.toFixed(decimals) : String(Math.round(n));
}

/**
 * Counts `[data-count]` numbers in `scope` up from 0 on first view; final DOM equals server DOM.
 * Runs only after the page has hydrated (see MotionRoot): it rewrites text and adds an inner
 * sr-only span, which would break hydration of server HTML React has not claimed.
 * Each number counts once per document (`data-counted`), and numbers inside a card that was
 * already shown (failsafe or an earlier visit) stay as they are, so nothing visible resets.
 */
export function countUp(scope: ParentNode): () => void {
  const els = [...scope.querySelectorAll<HTMLElement>("[data-count]")].filter(
    (el) => {
      if (el.dataset.counted !== undefined) return false;
      const card = el.closest("[data-reveal]");
      return !card || !shownBeforeMount(card);
    },
  );
  const stops: (() => void)[] = [];
  // Restores server state for any element mid-animation.
  const active = new Set<() => void>();

  for (const el of els) {
    const finalText = el.textContent ?? "";
    const parsed = parseCount(el.dataset.count ?? finalText);
    if (!parsed) continue;
    const decimals = String(parsed.number).split(".")[1]?.length ?? 0;
    const text = (v: number) =>
      `${parsed.prefix}${format(v, decimals)}${parsed.suffix}`;
    stops.push(
      onceInView(
        el,
        () => {
          el.dataset.counted = "";
          // Sighted users see the moving number; screen readers only ever get the final value.
          const shown = document.createElement("span");
          shown.setAttribute("aria-hidden", "true");
          const sr = document.createElement("span");
          sr.className = "sr-only";
          sr.textContent = finalText;
          let stopAnim: (() => void) | undefined;
          const finish = () => {
            stopAnim?.();
            active.delete(finish);
            el.textContent = finalText;
          };
          active.add(finish);
          try {
            shown.textContent = text(0);
            el.replaceChildren(shown, sr);
            const controls = animate(0, parsed.number, {
              duration: 1.1,
              ease: [0.22, 1, 0.36, 1],
              onUpdate: (v) => {
                shown.textContent = text(v);
              },
              onComplete: finish,
            });
            stopAnim = () => controls.stop();
          } catch {
            finish();
          }
        },
        0.5,
      ),
    );
  }

  return () => {
    for (const stop of stops.splice(0)) stop();
    for (const finish of [...active]) finish();
  };
}
