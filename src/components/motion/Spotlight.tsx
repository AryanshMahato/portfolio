/** Feeds the cursor position into `--spot-x/--spot-y` on `[data-spotlight]` tiles, once per frame. */
export function spotlight(scope: ParentNode): () => void {
  const tiles = [...scope.querySelectorAll<HTMLElement>("[data-spotlight]")];
  // Latest pointer position per tile; layout is read once per frame in the flush.
  const pending = new Map<HTMLElement, { x: number; y: number }>();
  let frame = 0;

  const flush = () => {
    frame = 0;
    for (const [tile, p] of pending) {
      const r = tile.getBoundingClientRect();
      tile.style.setProperty("--spot-x", `${p.x - r.left}px`);
      tile.style.setProperty("--spot-y", `${p.y - r.top}px`);
    }
    pending.clear();
  };

  const listeners = tiles.map((tile) => {
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      pending.set(tile, { x: e.clientX, y: e.clientY });
      if (!frame) frame = requestAnimationFrame(flush);
    };
    tile.addEventListener("pointermove", onMove);
    return () => tile.removeEventListener("pointermove", onMove);
  });

  return () => {
    for (const off of listeners) off();
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    pending.clear();
    for (const tile of tiles) {
      tile.style.removeProperty("--spot-x");
      tile.style.removeProperty("--spot-y");
      if (tile.getAttribute("style") === "") tile.removeAttribute("style");
    }
  };
}
