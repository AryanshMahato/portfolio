import { countUp } from "./CountUp";
import { driversAnimator } from "./DriversAnimator";
import { heroWire } from "./HeroWire";
import { lift } from "./Lift";
import { pipelineAnimator } from "./PipelineAnimator";
import { reveal } from "./Reveal";
import { spotlight } from "./Spotlight";

declare global {
  interface Window {
    __richMotion?: boolean;
    __richChunk?: string;
  }
}

/**
 * Each enhancer animates existing server-rendered DOM inside `scope` (the page's `<main>`)
 * and returns a cleanup. It never queries `document`: cached routes stay in the DOM, hidden.
 */
type Enhancer = (scope: ParentNode) => (() => void) | undefined;

const enhancers: Enhancer[] = [
  reveal,
  countUp,
  heroWire,
  lift,
  spotlight,
  driversAnimator,
  pipelineAnimator,
];

// Unique literal so e2e can identify this chunk in the production build.
const CHUNK_MARKER = "rich-motion-chunk";

let current: { cleanups: (() => void)[] } | null = null;

function teardown(m: { cleanups: (() => void)[] }): void {
  if (current !== m) return;
  current = null;
  for (const cleanup of m.cleanups.splice(0)) {
    try {
      cleanup();
    } catch {
      // Keep tearing down the rest.
    }
  }
  delete window.__richMotion;
}

/**
 * Enhances the page inside `scope` and returns its teardown, which restores server state.
 * A new mount replaces any previous one, so effect ordering across routes never matters.
 */
export function mount(scope: ParentNode): () => void {
  if (current) teardown(current);
  const m = { cleanups: [] as (() => void)[] };
  current = m;
  for (const enhance of enhancers) {
    try {
      const cleanup = enhance(scope);
      if (cleanup) m.cleanups.push(cleanup);
    } catch {
      // One failing enhancer must not stop the others.
    }
  }
  window.__richChunk = CHUNK_MARKER;
  window.__richMotion = true;
  return () => teardown(m);
}
