export interface AutoplayClock {
  setInterval: (fn: () => void, ms: number) => unknown;
  clearInterval: (id: unknown) => void;
}

export interface AutoplayOptions {
  count: number;
  intervalMs: number;
  onStep: (i: number) => void;
  /** Step already showing when autoplay takes over; ticks continue from it. Defaults to 0. */
  initial?: number;
  /** Injectable for tests; defaults to the global timers. */
  clock?: AutoplayClock;
}

export interface Autoplay {
  start(): void;
  stop(): void;
  userPicked(i: number): void;
  current(): number;
}

const globalClock: AutoplayClock = {
  setInterval: (fn, ms) => setInterval(fn, ms),
  clearInterval: (id) => clearInterval(id as ReturnType<typeof setInterval>),
};

/** Pure timer logic: steps through `count` items on an interval; a user pick ends autoplay for good. */
export function createAutoplay(opts: AutoplayOptions): Autoplay {
  const clock = opts.clock ?? globalClock;
  let cur = opts.initial ?? 0;
  let timer: unknown;
  let running = false;
  let picked = false;

  const stop = () => {
    if (!running) return;
    running = false;
    clock.clearInterval(timer);
  };

  return {
    start() {
      if (running || picked) return;
      running = true;
      timer = clock.setInterval(() => {
        cur = (cur + 1) % opts.count;
        opts.onStep(cur);
      }, opts.intervalMs);
    },
    stop,
    userPicked(i) {
      picked = true;
      cur = i;
      stop();
    },
    current: () => cur,
  };
}
