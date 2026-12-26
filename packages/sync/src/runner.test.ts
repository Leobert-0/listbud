import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSyncRunner, type RunResult } from "./runner";

const nothing: RunResult = { pushed: 0, pulled: 0, failed: 0, retryAt: null };
const offline = () => Promise.reject(new TypeError("fetch failed"));
const MINUTE = 60_000;

beforeEach(() => void vi.useFakeTimers({ now: new Date("2026-12-25T04:00:00Z") }));
afterEach(() => void vi.useRealTimers());

function startWith(run: () => Promise<RunResult>) {
  const work = vi.fn(run);
  const runner = createSyncRunner({ run: work });
  runner.start();
  return { runner, work };
}

describe("a run", () => {
  it("starts at once, and then every 5 minutes", async () => {
    const { work, runner } = startWith(async () => nothing);
    expect(work).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(5 * MINUTE);
    expect(work).toHaveBeenCalledTimes(2);
    runner.stop();
    await vi.advanceTimersByTimeAsync(60 * MINUTE);
    expect(work).toHaveBeenCalledTimes(2);
  });

  it("comes once, 5 seconds after the first of several changes", async () => {
    const { work, runner } = startWith(async () => nothing);
    await vi.advanceTimersByTimeAsync(0);
    runner.soon();
    await vi.advanceTimersByTimeAsync(3_000);
    runner.soon();
    await vi.advanceTimersByTimeAsync(2_000);
    expect(work).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(work).toHaveBeenCalledTimes(2);
  });

  it("is never beside another one, and comes once more when it was asked for meanwhile", async () => {
    let atOnce = 0;
    let most = 0;
    const { work, runner } = startWith(async () => {
      atOnce += 1;
      most = Math.max(most, atOnce);
      await new Promise((done) => setTimeout(done, 1_000));
      atOnce -= 1;
      return nothing;
    });
    void runner.now();
    void runner.now();
    await vi.advanceTimersByTimeAsync(3_000);
    expect(work).toHaveBeenCalledTimes(2);
    expect(most).toBe(1);
  });

  it("comes when a refused entry may be tried again", async () => {
    const { work } = startWith(async () => ({ ...nothing, failed: 1, retryAt: new Date(Date.now() + 20_000) }));
    await vi.advanceTimersByTimeAsync(19_999);
    expect(work).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(work).toHaveBeenCalledTimes(2);
  });
});

describe("a failed run", () => {
  it("comes again after 5, 10 and 20 seconds, and at least every 15 minutes", async () => {
    const { work, runner } = startWith(offline);
    for (const [wait, runs] of [
      [5_000, 2],
      [10_000, 3],
      [20_000, 4],
    ] as const) {
      await vi.advanceTimersByTimeAsync(wait - 1);
      expect(work).toHaveBeenCalledTimes(runs - 1);
      await vi.advanceTimersByTimeAsync(1);
      expect(work).toHaveBeenCalledTimes(runs);
    }
    expect(runner.state()).toMatchObject({ running: false, finishedAt: null, error: { code: "offline" } });
    await vi.advanceTimersByTimeAsync(60 * MINUTE);
    const before = work.mock.calls.length;
    await vi.advanceTimersByTimeAsync(15 * MINUTE);
    expect(work.mock.calls.length).toBe(before + 1);
  });

  it("is forgotten after a good one", async () => {
    const { work, runner } = startWith(offline);
    await vi.advanceTimersByTimeAsync(5_000);
    work.mockResolvedValue(nothing);
    const seen = vi.fn();
    runner.subscribe(seen);
    await runner.now(); // the connection is back
    expect(runner.state()).toEqual({ running: false, finishedAt: new Date(), error: null });
    expect(seen).toHaveBeenCalled();
    work.mockImplementationOnce(offline);
    await runner.now();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(work).toHaveBeenCalledTimes(5);
  });
});
