import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

type SessionStorage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
};

type Options = {
  url: string;
  publishableKey: string;
  /** Keeps the session across restarts. */
  storage: SessionStorage;
  /** For tests: a project that is not on the network. */
  fetch?: typeof fetch;
};

/** The one client of the app. */
export function openProject({ url, publishableKey, storage, fetch }: Options): SupabaseClient<Database> {
  return createClient<Database>(url, publishableKey, {
    auth: { storage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    // Reading would try again for 7 seconds before it says that there is no connection. Sync has its own waiting times.
    db: { retry: false },
    ...(fetch && { global: { fetch } }),
  });
}
