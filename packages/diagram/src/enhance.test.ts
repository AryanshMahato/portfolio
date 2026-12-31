// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { renderDiagram } from "./compile";
import { enhance } from "./enhance";
import { testConfig } from "./test-support";

const SOURCE = (
  steps: "hover" | "scroll",
) => `diagram "T" { highlightOnHover: true, steps: ${steps} }
node a "A" { hover: "Note A" }
node b "B" { hover: "Note B", hoverAnchor: cursor }
node c "C" { hover: "Note C", hoverAt: left }
node d "D" { hover: "Note D", highlightOnHover: false, hoverAt: top }
a -> b
b -> c
c -> d
step "One" { a, b }
step "Two" { c, d }`;

type Rect = { left: number; top: number; width: number; height: number };
const rects = new WeakMap<Element, Rect>();
const original = Element.prototype.getBoundingClientRect;

class FakeObserver {
  static all: FakeObserver[] = [];
  targets: Element[] = [];
  constructor(
    public cb: (
      entries: { target: Element; isIntersecting: boolean }[],
    ) => void,
    public options?: { rootMargin?: string },
  ) {
    FakeObserver.all.push(this);
  }
  observe(t: Element) {
    this.targets.push(t);
  }
  unobserve() {}
  disconnect() {
    this.targets = [];
  }
}

let root: HTMLElement;

async function mount(steps: "hover" | "scroll" = "hover", sticky = false) {
  const r = await renderDiagram(SOURCE(steps), testConfig, "t");
  root = document.createElement("figure");
  root.innerHTML = `<div ${sticky ? 'data-dg-sticky style="position: sticky"' : ""}><div class="dg-root" data-dg="t">${r.html}</div></div><ol data-dg-steps-list>${r.description.steps
    .map(
      (s) =>
        `<li data-dg-step data-dg-ids="${s.ids.join(",")}">${s.title}</li>`,
    )
    .join("")}</ol>`;
  document.body.appendChild(root);
  rects.set(root.querySelector(".dg-wide") as Element, {
    left: 0,
    top: 0,
    width: 800,
    height: 300,
  });
  const place = (id: string, left: number, top: number) =>
    rects.set(node(id), { left, top, width: 100, height: 40 });
  place("a", 100, 200);
  place("b", 300, 200);
  place("c", 8, 200);
  place("d", 500, 70);
}

const node = (id: string) =>
  root.querySelector(`.dg-wide [data-node="${id}"]`) as Element;
const wide = () => root.querySelector(".dg-wide") as Element;
const note = () => root.querySelector(".dg-note") as HTMLElement | null;
const lit = () =>
  [...wide().querySelectorAll(".is-on")].map(
    (e) =>
      (e as Element).getAttribute("data-node") ??
      `${e.getAttribute("data-from")}-${e.getAttribute("data-to")}:${e.getAttribute("class")?.split(" ")[0]}`,
  );
const fire = (el: Element, type: string, init: Record<string, unknown> = {}) =>
  el.dispatchEvent(
    new (
      window as unknown as { PointerEvent: typeof PointerEvent }
    ).PointerEvent(type, {
      bubbles: type !== "pointerenter" && type !== "pointerleave",
      ...init,
    }),
  );

beforeEach(() => {
  FakeObserver.all = [];
  (
    globalThis as unknown as { IntersectionObserver: unknown }
  ).IntersectionObserver = FakeObserver;
  Element.prototype.getBoundingClientRect = function (this: Element) {
    const r = rects.get(this) ?? { left: 0, top: 0, width: 0, height: 0 };
    return {
      ...r,
      x: r.left,
      y: r.top,
      right: r.left + r.width,
      bottom: r.top + r.height,
      toJSON() {},
    } as DOMRect;
  };
});
afterEach(() => {
  Element.prototype.getBoundingClientRect = original;
  document.body.innerHTML = "";
});

describe("enhance", () => {
  it("rests normally", async () => {
    await mount();
    enhance(root);
    expect(root.querySelectorAll(".dg-dim, .is-on")).toHaveLength(0);
    expect(note()?.hidden ?? true).toBe(true);
  });

  it("hover shows the note and lights only the node's own edges", async () => {
    await mount();
    enhance(root);
    fire(node("b"), "pointerenter", { clientX: 320, clientY: 210 });
    expect(note()?.hidden).toBe(false);
    expect(note()?.textContent).toContain("B");
    expect(note()?.textContent).toContain("Note B");
    expect(wide().classList.contains("dg-dim")).toBe(true);
    const on = lit();
    for (const id of ["a", "b", "c"]) expect(on).toContain(id);
    expect(on).not.toContain("d");
    expect(on).toContain("a-b:dg-edge");
    expect(on).toContain("b-c:dg-edge");
    expect(on).not.toContain("c-d:dg-edge");
  });

  it("highlight off still shows the note", async () => {
    await mount();
    enhance(root);
    fire(node("d"), "pointerenter");
    expect(note()?.textContent).toContain("Note D");
    expect(wide().classList.contains("dg-dim")).toBe(false);
  });

  it("leaving returns to rest", async () => {
    await mount();
    enhance(root);
    fire(node("a"), "pointerenter");
    fire(node("a"), "pointerleave");
    expect(root.querySelectorAll(".dg-dim, .is-on")).toHaveLength(0);
    expect(note()?.hidden).toBe(true);
  });

  it("Escape clears", async () => {
    await mount();
    enhance(root);
    node("a").dispatchEvent(new FocusEvent("focus"));
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(root.querySelectorAll(".dg-dim, .is-on")).toHaveLength(0);
    expect(note()?.hidden).toBe(true);
  });

  it("focus behaves like hover and blur clears", async () => {
    await mount();
    enhance(root);
    expect(node("a").getAttribute("tabindex")).toBe("0");
    node("a").dispatchEvent(new FocusEvent("focus"));
    expect(note()?.textContent).toContain("Note A");
    node("a").dispatchEvent(new FocusEvent("blur"));
    expect(note()?.hidden).toBe(true);
  });

  it("tap toggles and a tap elsewhere clears", async () => {
    await mount();
    enhance(root);
    fire(node("a"), "click", { clientX: 120, clientY: 210 });
    expect(note()?.hidden).toBe(false);
    fire(node("a"), "pointerleave");
    expect(note()?.hidden).toBe(false);
    fire(document.body, "click");
    expect(note()?.hidden).toBe(true);
    expect(root.querySelectorAll(".dg-dim")).toHaveLength(0);
  });

  it("places the note on the configured side and flips at the edge", async () => {
    await mount();
    enhance(root);
    fire(node("c"), "pointerenter"); // hoverAt left, but the node is at x 8
    expect(Number.parseFloat(note()?.style.left ?? "0")).toBeGreaterThanOrEqual(
      108,
    );
    fire(node("c"), "pointerleave");
    fire(node("d"), "pointerenter"); // hoverAt top, but the node is at y 70
    expect(Number.parseFloat(note()?.style.top ?? "0")).toBeGreaterThanOrEqual(
      110,
    );
  });

  it("cursor anchor follows the pointer", async () => {
    await mount();
    enhance(root);
    fire(node("b"), "pointerenter", { clientX: 310, clientY: 210 });
    fire(node("b"), "pointermove", { clientX: 300, clientY: 200 });
    expect(Number.parseFloat(note()?.style.left ?? "0")).toBeGreaterThanOrEqual(
      312,
    );
  });

  it("hover steps light only while hovered", async () => {
    await mount("hover");
    enhance(root);
    const [one] = root.querySelectorAll("[data-dg-step]");
    expect(one.getAttribute("tabindex")).toBe("0");
    fire(one, "pointerenter");
    expect(one.classList.contains("is-on")).toBe(true);
    expect(lit()).toEqual(expect.arrayContaining(["a", "b", "a-b:dg-edge"]));
    expect(lit()).not.toContain("b-c:dg-edge");
    fire(one, "pointerleave");
    expect(root.querySelectorAll(".dg-dim, .is-on")).toHaveLength(0);
  });

  it("scroll steps light from the observer and rest between steps", async () => {
    await mount("scroll", true);
    enhance(root);
    const io = FakeObserver.all.find(
      (o) => o.options?.rootMargin === "-50% 0px -50% 0px",
    );
    if (!io) throw new Error("no step observer");
    const [one] = root.querySelectorAll("[data-dg-step]");
    io.cb([{ target: one, isIntersecting: true }]);
    expect(one.classList.contains("is-on")).toBe(true);
    expect(lit()).toContain("a");
    io.cb([{ target: one, isIntersecting: false }]);
    expect(root.querySelectorAll(".dg-dim, .is-on")).toHaveLength(0);
  });

  it("applies the diagram's note font", async () => {
    const r = await renderDiagram(
      `diagram "T" { noteSize: 16 }\nnode a "A" { hover: "Note A" }\nnode b "B"\na -> b`,
      testConfig,
      "nf",
    );
    root = document.createElement("figure");
    root.innerHTML = `<div class="dg-root" data-dg="nf">${r.html}</div>`;
    document.body.appendChild(root);
    rects.set(root.querySelector(".dg-wide") as Element, {
      left: 0,
      top: 0,
      width: 800,
      height: 300,
    });
    enhance(root);
    fire(node("a"), "pointerenter");
    expect(note()?.style.fontSize).toBe("16px");
  });

  it("tapping a node in another diagram clears this diagram's pinned note", async () => {
    await mount();
    const first = root;
    enhance(first);
    const r = await renderDiagram(SOURCE("hover"), testConfig, "t2");
    const second = document.createElement("figure");
    second.innerHTML = `<div class="dg-root" data-dg="t2">${r.html}</div>`;
    document.body.appendChild(second);
    enhance(second);
    fire(node("a"), "click", { clientX: 120, clientY: 210 });
    expect(first.querySelector(".dg-note")?.hasAttribute("hidden")).toBe(false);
    fire(second.querySelector('.dg-wide [data-node="b"]') as Element, "click", {
      clientX: 10,
      clientY: 10,
    });
    expect((first.querySelector(".dg-note") as HTMLElement).hidden).toBe(true);
    expect((second.querySelector(".dg-note") as HTMLElement).hidden).toBe(
      false,
    );
  });

  it("a note never sits under the header and keeps its side when only the top overflows", async () => {
    await mount();
    enhance(root);
    rects.set(node("a"), { left: 100, top: 20, width: 100, height: 40 }); // hoverAt right, near the top
    fire(node("a"), "pointerenter");
    expect(Number.parseFloat(note()?.style.top ?? "0")).toBeGreaterThanOrEqual(
      64,
    );
    expect(Number.parseFloat(note()?.style.left ?? "0")).toBeGreaterThanOrEqual(
      212,
    );
  });

  it("focusable nodes get a name, and their diagram becomes a group", async () => {
    await mount();
    enhance(root);
    expect(wide().getAttribute("role")).toBe("group");
    const b = node("b");
    expect(b.getAttribute("tabindex")).toBe("0");
    expect(b.getAttribute("aria-label")).toContain(
      b.getAttribute("data-label") ?? "?",
    );
  });

  it("cleanup restores the markup exactly", async () => {
    await mount("hover");
    const before = root.innerHTML;
    const cleanup = enhance(root);
    fire(node("b"), "pointerenter");
    fire(root.querySelectorAll("[data-dg-step]")[1], "pointerenter");
    cleanup();
    expect(root.innerHTML).toBe(before);
  });
});
