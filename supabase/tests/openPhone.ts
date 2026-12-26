import { createLocalRepositories, openDb } from "@listbud/data";
import type { Result } from "@listbud/domain";
import { createCloud, openProject } from "@listbud/sync";
import { vi } from "vitest";
import type { FakeProject } from "./fakeProject";

let phones = 0;

/** What a test expects to work. */
export function dataOf<T>(result: Result<T>): T {
  if (!result.ok) throw new Error(result.error.messageKey, { cause: result.error });
  return result.data;
}

/** A phone with its own database, connected to the project. */
export function openPhone(project: FakeProject) {
  phones += 1;
  const network = { connected: true };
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
      if (!network.connected) throw new TypeError("fetch failed");
      return project.fetch(input, init);
    },
  });
  const db = openDb(`phone-${phones}`);
  const copyPhoto = vi.fn(async (_from: string, _to: string) => {});
  return {
    ...createCloud({ supabase, db, copyPhoto }),
    db,
    records: createLocalRepositories(db),
    supabase,
    copyPhoto,
    network,
  };
}
export type Phone = ReturnType<typeof openPhone>;
