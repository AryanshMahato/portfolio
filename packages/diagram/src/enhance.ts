/**
 * Browser behaviour for rendered diagrams: hover, focus and tap notes, highlighting and story
 * steps. Framework-free. `root` holds one `.dg-root` and, optionally, a step list
 * (`[data-dg-steps-list]` with `[data-dg-step][data-dg-ids]` items). `root` must be a positioned
 * element (e.g. `position: relative`): notes are placed absolutely inside it. In `scroll` step
 * mode the host marks the diagram column `data-dg-sticky`; steps follow the scroll only while
 * that column is `position: sticky`. Returns a cleanup that restores the server markup exactly.
 */
export function enhance(root: Element): () => void {
  const ac = new AbortController();
  const on = <K extends keyof HTMLElementEventMap>(
    el: EventTarget,
    type: K | string,
    fn: (e: Event) => void,
  ) => el.addEventListener(type, fn, { signal: ac.signal });
  /** Attributes the enhancer may change; cleanup puts each back exactly. */
  const KEPT = ["class", "tabindex", "role", "aria-label"] as const;
  const touched = new Map<Element, (string | null)[]>();
  const touch = (el: Element) => {
    if (!touched.has(el))
      touched.set(
        el,
        KEPT.map((a) => el.getAttribute(a)),
      );
    return el;
  };
  const svgs = [...root.querySelectorAll<SVGSVGElement>("svg.dg-svg")];
  if (!svgs.length) return () => {};
  const visible = () =>
    svgs.find((s) => s.getBoundingClientRect().width > 0) ?? svgs[0];

  let noteEl: HTMLElement | null = null;
  const note = () => {
    if (!noteEl) {
      noteEl = document.createElement("div");
      noteEl.className = "dg-note";
      noteEl.hidden = true;
      root.appendChild(noteEl);
    }
    return noteEl;
  };

  // ---- highlighting ----
  const clear = () => {
    for (const s of svgs) {
      if (s.classList.contains("dg-dim")) touch(s).classList.remove("dg-dim");
      for (const el of s.querySelectorAll(".is-on"))
        touch(el).classList.remove("is-on");
    }
  };
  const light = (
    svg: SVGSVGElement,
    ids: Set<string>,
    edge: (from: string, to: string) => boolean,
  ) => {
    clear();
    touch(svg).classList.add("dg-dim");
    for (const n of svg.querySelectorAll<SVGElement>(".dg-node"))
      if (ids.has(n.dataset.node ?? "")) touch(n).classList.add("is-on");
    for (const el of svg.querySelectorAll<SVGElement>(
      ".dg-edge, .dg-elabel, .dg-packet",
    ))
      if (edge(el.dataset.from ?? "", el.dataset.to ?? ""))
        touch(el).classList.add("is-on");
  };
  const neighbours = (svg: SVGSVGElement, id: string) => {
    const set = new Set([id]);
    for (const e of svg.querySelectorAll<SVGElement>(".dg-edge")) {
      if (e.dataset.from === id) set.add(e.dataset.to ?? "");
      if (e.dataset.to === id) set.add(e.dataset.from ?? "");
    }
    return set;
  };

  // ---- story steps ----
  const steps = [...root.querySelectorAll<HTMLElement>("[data-dg-step]")];
  const mode = svgs[0].dataset.dgSteps === "scroll" ? "scroll" : "hover";
  const sticky = root.querySelector("[data-dg-sticky]");
  const beside = () =>
    !!sticky && getComputedStyle(sticky).position === "sticky";
  let scrollStep: HTMLElement | null = null;
  const lightStep = (li: HTMLElement | null) => {
    for (const s of steps)
      if (s.classList.contains("is-on") && s !== li)
        touch(s).classList.remove("is-on");
    if (!li) return clear();
    touch(li).classList.add("is-on");
    const ids = new Set((li.dataset.dgIds ?? "").split(",").filter(Boolean));
    light(visible(), ids, (a, b) => ids.has(a) && ids.has(b));
  };
  const rest = () => {
    if (mode === "scroll" && scrollStep && beside()) lightStep(scrollStep);
    else lightStep(null);
  };

  // ---- notes ----
  const place = (n: SVGElement, pt: { x: number; y: number } | null) => {
    const el = note();
    const at = n.dataset.hoverAt ?? "right";
    const r =
      pt && n.dataset.hoverAnchor === "cursor"
        ? { left: pt.x, right: pt.x, top: pt.y, bottom: pt.y }
        : n.getBoundingClientRect();
    const box = root.getBoundingClientRect();
    const tw = el.offsetWidth;
    const th = el.offsetHeight;
    const gap = 12;
    const midY = (r.top + r.bottom) / 2 - th / 2;
    const midX = (r.left + r.right) / 2 - tw / 2;
    const spots: Record<string, [number, number]> = {
      right: [r.right + gap, midY],
      left: [r.left - gap - tw, midY],
      top: [midX, r.top - gap - th],
      bottom: [midX, r.bottom + gap],
    };
    const flip: Record<string, string> = {
      right: "left",
      left: "right",
      top: "bottom",
      bottom: "top",
    };
    // Stay below a sticky header (`--dg-top` on the root, 64px by default). Flip only along the
    // axis that overflows, then clamp inside the viewport.
    const top =
      Number.parseFloat(getComputedStyle(root).getPropertyValue("--dg-top")) ||
      64;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let [x, y] = spots[at] ?? spots.right;
    const horizontal = at === "left" || at === "right";
    const out = horizontal ? x < 0 || x + tw > vw : y < top || y + th > vh;
    if (out) [x, y] = spots[flip[at] ?? "left"];
    x = Math.max(4, Math.min(x, vw - tw - 4));
    y = Math.max(top + 4, Math.min(y, vh - th - 4));
    el.style.left = `${x - box.left}px`;
    el.style.top = `${y - box.top}px`;
  };
  let pinned: SVGElement | null = null;
  const show = (
    svg: SVGSVGElement,
    n: SVGElement,
    pt: { x: number; y: number } | null,
  ) => {
    const id = n.dataset.node ?? "";
    if (n.hasAttribute("data-highlight"))
      light(svg, neighbours(svg, id), (a, b) => a === id || b === id);
    else clear();
    const text = n.dataset.hover;
    const el = note();
    if (!text) {
      el.hidden = true;
      return;
    }
    el.replaceChildren();
    const b = document.createElement("b");
    b.textContent = n.dataset.label ?? id;
    el.append(b, document.createTextNode(text));
    el.style.cssText = svg.dataset.dgNoteStyle ?? "";
    el.hidden = false;
    place(n, pt);
  };
  const hide = () => {
    pinned = null;
    if (noteEl) noteEl.hidden = true;
    rest();
  };
  const point = (e: Event) =>
    "clientX" in e && typeof (e as MouseEvent).clientX === "number"
      ? { x: (e as MouseEvent).clientX, y: (e as MouseEvent).clientY }
      : null;

  for (const svg of svgs)
    for (const n of svg.querySelectorAll<SVGElement>(
      ".dg-node[data-hover], .dg-node[data-highlight]",
    )) {
      touch(n).setAttribute("tabindex", "0");
      // role="img" hides its children from assistive tech; a focusable node needs a name and a
      // diagram that exposes its children.
      touch(svg).setAttribute("role", "group");
      const label = n.dataset.label ?? "";
      n.setAttribute(
        "aria-label",
        n.dataset.hover ? `${label}: ${n.dataset.hover}` : label,
      );
      on(n, "pointerenter", (e) => show(svg, n, point(e)));
      on(n, "pointermove", (e) => {
        if (n.dataset.hoverAnchor === "cursor" && noteEl && !noteEl.hidden)
          place(n, point(e));
      });
      on(n, "pointerleave", () => {
        if (pinned !== n) hide();
      });
      on(n, "focus", () => show(svg, n, null));
      on(n, "blur", () => hide());
      on(n, "click", (e) => {
        if (pinned === n) return hide();
        pinned = n;
        show(svg, n, point(e));
      });
    }
  // A click anywhere outside the pinned node clears it, including a node in another diagram.
  on(document, "click", (e) => {
    if (pinned && !(e.target instanceof Node && pinned.contains(e.target)))
      hide();
  });
  on(document, "keydown", (e) => {
    if ((e as KeyboardEvent).key === "Escape") hide();
  });

  for (const li of steps) {
    touch(li).setAttribute("tabindex", "0");
    const hoverLike = () => mode === "hover" || !beside();
    on(li, "pointerenter", () => {
      if (hoverLike()) lightStep(li);
    });
    on(li, "pointerleave", () => {
      if (hoverLike() && document.activeElement !== li) lightStep(null);
    });
    on(li, "focus", () => {
      if (hoverLike()) lightStep(li);
    });
    on(li, "blur", () => {
      if (hoverLike()) lightStep(null);
    });
  }

  const observers: IntersectionObserver[] = [];
  if (
    mode === "scroll" &&
    steps.length &&
    typeof IntersectionObserver !== "undefined"
  ) {
    const inBand = new Set<Element>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) inBand.add(e.target);
          else inBand.delete(e.target);
        }
        if (!beside()) return;
        scrollStep = steps.find((s) => inBand.has(s)) ?? null;
        if (!pinned) lightStep(scrollStep);
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    for (const s of steps) io.observe(s);
    observers.push(io);
  }
  if (typeof IntersectionObserver !== "undefined") {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const s = e.target as SVGSVGElement;
        if (e.isIntersecting) s.unpauseAnimations?.();
        else s.pauseAnimations?.();
      }
    });
    for (const s of svgs) io.observe(s);
    observers.push(io);
  }

  return () => {
    ac.abort();
    for (const o of observers) o.disconnect();
    for (const s of svgs) s.unpauseAnimations?.();
    noteEl?.remove();
    noteEl = null;
    for (const [el, was] of touched)
      KEPT.forEach((a, i) => {
        const v = was[i];
        if (v === null) el.removeAttribute(a);
        else el.setAttribute(a, v);
      });
  };
}
