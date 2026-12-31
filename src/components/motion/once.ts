import { inView } from "motion";

/** Runs `cb` the first time `el` enters the viewport. Returns a stop function. */
export function onceInView(
  el: Element,
  cb: () => void,
  amount: number,
): () => void {
  let fired = false;
  const stop = inView(
    el,
    () => {
      if (fired) return;
      fired = true;
      queueMicrotask(() => stop());
      cb();
    },
    { amount },
  );
  return stop;
}
