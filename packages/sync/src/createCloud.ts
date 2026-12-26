import { type CopyPhoto, createDeviceHousehold, type ListBudDb } from "@listbud/data";
import type { SupabaseClient } from "@supabase/supabase-js";
import { type AccountClient, createAccountClient } from "./account";
import { type Connection, createConnection } from "./connection";
import { createHouseholdClient } from "./households";

/** Everything the app does with the server. */
export type Cloud = { account: AccountClient; connection: Connection };

export function createCloud({
  supabase,
  db,
  copyPhoto,
}: {
  supabase: SupabaseClient;
  db: ListBudDb;
  copyPhoto: CopyPhoto;
}): Cloud {
  return {
    account: createAccountClient(supabase),
    connection: createConnection({
      households: createHouseholdClient(supabase),
      device: createDeviceHousehold(db),
      userId: async () => (await supabase.auth.getSession()).data.session?.user.id ?? null,
      copyPhoto,
    }),
  };
}
