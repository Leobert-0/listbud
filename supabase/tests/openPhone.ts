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
  const copyPhoto = vi.fn(async (_from: string, _to: string) => {});
  const onChanged = vi.fn();
  const outbox = createOutbox(db);
  const inbox = createInbox(db);
  return {
    ...createCloud({ supabase, db, copyPhoto, onChanged }),
    onChanged,
    db,
    records: createLocalRepositories(db),
    supabase,
    copyPhoto,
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
