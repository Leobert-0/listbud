import {
  createDeviceHousehold,
  createInbox,
  createOutbox,
  createPhotoQueue,
  type ListBudDb,
  type SyncProgress,
} from "@listbud/data";
import type { Receipt, Result } from "@listbud/domain";
import type { SupabaseClient } from "@supabase/supabase-js";
import { type AccountClient, createAccountClient } from "./account";
import { type Ask, createAsk } from "./ask";
import { type Connection, createConnection } from "./connection";
import { createHouseholdClient } from "./households";
import { createMembers, type Members } from "./members";
import { fetchPhoto, type PhotoSize, type PhotoStore } from "./photos";
import { createSyncRunner, type SyncRunner } from "./runner";
import { syncOnce } from "./syncOnce";

/** Everything the app does with the server. */
export type Cloud = {
  account: AccountClient;
  connection: Connection;
  members: Members;
  sync: SyncRunner;
  progress: {
    /** Calls at once and after every change. Returns how to stop. */
    watch(listener: (progress: SyncProgress) => void): () => void;
    /** Sends again what the server refused. */
    tryAgain(): Promise<void>;
  };
  /** A photo that another phone took. */
  fetchPhoto(receipt: Receipt, size: PhotoSize): Promise<Result<Blob>>;
  /** Version 1 has no model provider. Only scripted tests enable online answers. */
  supportsOnlineAsk: boolean;
  ask: Ask;
};

export function createCloud({
  supabase,
  db,
  photos,
  mayUpload = async () => true,
  onChanged = () => {},
}: {
  supabase: SupabaseClient;
  db: ListBudDb;
  photos: PhotoStore;
  mayUpload?: () => Promise<boolean>;
  /** Records on this device were replaced by newer ones. */
  onChanged?: () => void;
}): Cloud {
  const households = createHouseholdClient(supabase);
  const device = createDeviceHousehold(db);
  const outbox = createOutbox(db);
  const inbox = createInbox(db);
  const queue = createPhotoQueue(db);
  /** For a receipt that gets another ID. A photo that is not on this device is left out. */
  const copyPhoto = async (from: string, to: string) => {
    for (const size of ["full", "small"] as const) {
      const photo = await photos.read(from, size);
      if (photo) await photos.write(to, size, photo);
    }
  };
  const userId = async () => (await supabase.auth.getSession()).data.session?.user.id ?? null;
  const sync = createSyncRunner({
    run: () => syncOnce({ supabase, households, device, outbox, inbox, queue, photos, mayUpload, userId, onChanged }),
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
    members: createMembers({ households, device, connection, sync, userId }),
    sync,
    progress: {
      watch: (listener) => outbox.watch(listener),
      async tryAgain() {
        await outbox.retryAll();
        await sync.now();
      },
    },
    fetchPhoto: (receipt, size) => fetchPhoto(supabase, receipt, size),
    supportsOnlineAsk: false,
    ask: createAsk(supabase),
  };
}
