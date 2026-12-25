const MAX_DELAY_MS = 150;

type AsyncMethod = (...args: never[]) => Promise<unknown>;

export function randomDelay(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, Math.random() * MAX_DELAY_MS));
}

/** The same repository, but every method waits first. */
export function withDelay<T extends Record<keyof T, AsyncMethod>>(repository: T, wait: () => Promise<void>): T {
  const delayed = Object.entries<AsyncMethod>(repository).map(([name, method]) => [
    name,
    async (...args: never[]) => {
      await wait();
      return method(...args);
    },
  ]);
  return Object.fromEntries(delayed) as T; // the same names with the same signatures
}
