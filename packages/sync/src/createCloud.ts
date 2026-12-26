import { type CopyPhoto, createDeviceHousehold, createInbox, createOutbox, type ListBudDb } from "@listbud/data";
import type { Result } from "@listbud/domain";
import type { SupabaseClient } from "@supabase/supabase-js";
import { type AccountClient, createAccountClient } from "./account";
import { type Connection, createConnection } from "./connection";
import { createHouseholdClient } from "./households";
import { createSyncRunner, type SyncRunner } from "./runner";
import { syncOnce } from "./syncOnce";

/** Everything the app does with the server. */
export type Cloud = { account: AccountClient; connection: Connection; sync: SyncRunner };

export function createCloud({
  supabase,
  db,
  copyPhoto,
  onChanged = () => {},
}: {
  supabase: SupabaseClient;
  db: ListBudDb;
  copyPhoto: CopyPhoto;
  /** Records on this device were replaced by newer ones. */
  onChanged?: () => void;
}): Cloud {
  const households = createHouseholdClient(supabase);
  const device = createDeviceHousehold(db);
  const outbox = createOutbox(db);
  const inbox = createInbox(db);
  const userId = async () => (await supabase.auth.getSession()).data.session?.user.id ?? null;
  const sync = createSyncRunner({
    run: () => syncOnce({ supabase, households, device, outbox, inbox, userId, onChanged }),
    onNewWork: (listener) => outbox.onNew(listener),
  });

  /** Another household is open, or this one is online now. */
  const thenSync =
    <Input extends unknown[], T>(work: (...input: Input) => Promise<Result<T>>) =>
    async (...input: Input): Promise<Result<T>> => {
      const result = await work(...input);
      if (result.ok) void sync.now();
      return result;
    };
  const connection = createConnection({ households, device, userId, copyPhoto });
  return {
    account: createAccountClient(supabase),
    connection: {
      check: thenSync(connection.check),
      putOnline: thenSync(connection.putOnline),
      join: thenSync(connection.join),
      addRecords: thenSync(connection.addRecords),
      leaveRecords: thenSync(connection.leaveRecords),
    },
    sync,
  };
}
