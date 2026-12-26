import { createInbox, createLocalRepositories, createOutbox, openDb } from "@listbud/data";
import type { Result } from "@listbud/domain";
import { createCloud, openProject, pullChanges, pushChanges } from "@listbud/sync";
import { vi } from "vitest";
import type { FakeProject } from "./fakeProject";

let phones = 0;

/** What a test expects to work. */
export function dataOf<T>(result: Result<T>): T {
  if (!result.ok) throw new Error(result.error.messageKey, { cause: result.error });
  return result.data;
}

type Network = {
  connected: boolean;
  /** What goes wrong with one request: it never arrives, or its reply does not come back. */
  lost: (request: Request) => "request" | "reply" | null;
};

/** A phone with its own database, connected to the project. */
export function openPhone(project: FakeProject) {
  phones += 1;
  const network: Network = { connected: true, lost: () => null };
  const session = new Map<string, string>();
  const supabase = openProject({
    url: project.url,
    publishableKey: "sb_publishable_fake",
    storage: {
      getItem: async (key) => session.get(key) ?? null,
      setItem: async (key, value) => void session.set(key, value),
      removeItem: async (key) => void session.delete(key),
    },
    fetch: async (input, init) => {
      const lost = network.connected ? network.lost(new Request(input, init)) : "request";
      if (lost === "request") throw new TypeError("fetch failed");
      const answer = await project.fetch(input, init);
      if (lost === "reply") throw new TypeError("fetch failed");
      return answer;
    },
  });
  const db = openDb(`phone-${phones}`);
  /** The photos on this phone, by the ID of their receipt and their size. */
  const files = new Map<string, Blob>();
  const photos = {
    read: async (id: string, size: string) => files.get(`${id} ${size}`) ?? null,
    write: async (id: string, size: string, photo: Blob) => void files.set(`${id} ${size}`, photo),
  };
  const mayUpload = vi.fn(async () => true);
  const onChanged = vi.fn();
  const outbox = createOutbox(db);
  const inbox = createInbox(db);
  const cloud = createCloud({ supabase, db, photos, mayUpload, onChanged });
  return {
    ...cloud,
    /** One run, as the app does it. Returns how it ended. */
    async runSync() {
      const { sync } = cloud;
      await new Promise<void>((resolve) => {
        const stop = sync.subscribe(() => {
          if (sync.state().running) return;
          stop();
          sync.stop(); // also what it planned next
          resolve();
        });
        sync.start();
      });
      return sync.state();
    },
    onChanged,
    db,
    records: createLocalRepositories(db),
    supabase,
    files,
    mayUpload,
    network,
    outbox,
    async pull(options: { pageSize?: number } = {}) {
      const householdId = (await db.syncState.get("currentHouseholdId"))?.value ?? "";
      return pullChanges({ supabase, inbox, householdId, ...options });
    },
    push: () => pushChanges({ supabase, outbox, now: () => new Date() }),
  };
}
export type Phone = ReturnType<typeof openPhone>;
