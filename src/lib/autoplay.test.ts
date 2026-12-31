import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createAutoplay } from "@/lib/autoplay";

describe("createAutoplay", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("starts at 0 and advances every interval, wrapping 5 to 0", () => {
    const steps: number[] = [];
    const a = createAutoplay({
      count: 6,
      intervalMs: 3500,
      onStep: (i) => steps.push(i),
    });
    expect(a.current()).toBe(0);
    a.start();
    vi.advanceTimersByTime(3499);
    expect(steps).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(steps).toEqual([1]);
    vi.advanceTimersByTime(3500 * 5);
    expect(steps).toEqual([1, 2, 3, 4, 5, 0]);
    expect(a.current()).toBe(0);
  });

  it("stop halts ticks and start resumes them without doubling", () => {
    const steps: number[] = [];
    const a = createAutoplay({
      count: 3,
      intervalMs: 1000,
      onStep: (i) => steps.push(i),
    });
    a.start();
    a.start();
    vi.advanceTimersByTime(1000);
    a.stop();
    vi.advanceTimersByTime(5000);
    expect(steps).toEqual([1]);
    a.start();
    vi.advanceTimersByTime(1000);
    expect(steps).toEqual([1, 2]);
  });

  it("never resumes after userPicked", () => {
    const steps: number[] = [];
    const a = createAutoplay({
      count: 6,
      intervalMs: 3500,
      onStep: (i) => steps.push(i),
    });
    a.start();
    a.userPicked(3);
    expect(a.current()).toBe(3);
    vi.advanceTimersByTime(20000);
    a.start();
    vi.advanceTimersByTime(20000);
    expect(steps).toEqual([]);
    expect(a.current()).toBe(3);
  });

  it("continues from the initial step it was seeded with", () => {
    const steps: number[] = [];
    const a = createAutoplay({
      count: 4,
      intervalMs: 1000,
      initial: 2,
      onStep: (i) => steps.push(i),
    });
    expect(a.current()).toBe(2);
    a.start();
    vi.advanceTimersByTime(2000);
    expect(steps).toEqual([3, 0]);
  });
});
