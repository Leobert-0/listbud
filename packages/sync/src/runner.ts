import { waitAfter } from "@listbud/data";
import { type AppError, logError, track } from "@listbud/domain";
import { toAppError } from "./errors";

/** What one run did. */
export type RunResult = {
  pushed: number;
  pulled: number;
  /** Refused by the server. They are tried again on their own. */
  failed: number;
  /** When a refused entry may be tried again. */
  retryAt: Date | null;
};

export type SyncState = {
  running: boolean;
  /** The last time that everything went through. */
  finishedAt: Date | null;
  /** Why the last run stopped. Null when it did not. */
  error: AppError | null;
};

export type SyncRunner = {
  /** Runs now, or once more when a run is busy. */
  now(): Promise<void>;
  /** Something was typed. Waits a moment, because more often follows. */
  soon(): void;
  start(): void;
  stop(): void;
  state(): SyncState;
  /** Returns how to stop. */
  subscribe(listener: () => void): () => void;
};

const AFTER_A_CHANGE_MS = 5_000;
const REGULARLY_MS = 5 * 60_000;

/** One run at a time. A failed run comes again after 5 seconds, then after twice as long, up to 15 minutes. */
export function createSyncRunner({ run }: { run: () => Promise<RunResult> }): SyncRunner {
  let state: SyncState = { running: false, finishedAt: null, error: null };
  let started = false;
  let again = false;
  let busy: Promise<void> | null = null;
  let failures = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let timerAt = Number.POSITIVE_INFINITY;
  const listeners = new Set<() => void>();

  const change = (next: Partial<SyncState>) => {
    state = { ...state, ...next };
    for (const listener of listeners) listener();
  };

  /** The nearest moment wins. */
  function plan(ms: number): void {
    const at = Date.now() + Math.max(0, ms);
    if (!started || at >= timerAt) return;
    clearTimeout(timer);
    timerAt = at;
    timer = setTimeout(() => void now(), at - Date.now());
  }
  function cancelPlan(): void {
    clearTimeout(timer);
    timerAt = Number.POSITIVE_INFINITY;
  }

  async function once(): Promise<void> {
    const startedAt = Date.now();
    try {
      const { retryAt, ...counts } = await run();
      failures = 0;
      change({ finishedAt: new Date(), error: null });
      if (counts.pushed + counts.pulled + counts.failed > 0) {
        track("sync_finished", { ...counts, durationMs: Date.now() - startedAt });
      }
      plan(REGULARLY_MS);
      if (retryAt) plan(retryAt.getTime() - Date.now());
    } catch (cause) {
      failures += 1;
      const error = toAppError(cause, "[sync/run]");
      if (error.code !== "offline") logError("[sync/run]", cause);
      change({ error });
      plan(waitAfter(failures));
    }
  }

  async function loop(): Promise<void> {
    change({ running: true });
    do {
      again = false;
      cancelPlan();
      await once();
    } while (again && started);
    change({ running: false });
  }

  function now(): Promise<void> {
    if (!started) return Promise.resolve();
    if (busy) {
      again = true;
      return busy;
    }
    busy = loop().finally(() => {
      busy = null;
    });
    return busy;
  }

  return {
    now,
    soon: () => plan(AFTER_A_CHANGE_MS),
    start() {
      if (started) return;
      started = true;
      failures = 0;
      void now();
    },
    stop() {
      started = false;
      cancelPlan();
    },
    state: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
