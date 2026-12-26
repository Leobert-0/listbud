import type { SyncProgress } from "@listbud/data";
import { err, ok } from "@listbud/domain";
import type { Account, Cloud, ConnectionState, SyncState } from "@listbud/sync";
import { vi } from "vitest";

type Options = { progress?: Partial<SyncProgress>; quiet?: SyncState };

/** Answers what the test wants. Everything works until a test changes one of the functions. */
export function createFakeCloud(
  state: ConnectionState = { kind: "empty" },
  { progress = {}, quiet = { running: false, finishedAt: null, error: null } }: Options = {},
) {
  let listener: (account: Account | null) => void = () => {};
  const done = async () => ok(undefined);
  const signedIn = async ({ email }: { email: string }) => {
    listener({ userId: "account", email });
    return ok(undefined);
  };
  const account = {
    signIn: vi.fn<Cloud["account"]["signIn"]>(signedIn),
    createAccount: vi.fn<Cloud["account"]["createAccount"]>(async () => ok("confirm")),
    confirm: vi.fn<Cloud["account"]["confirm"]>(signedIn),
    sendConfirmCode: vi.fn<Cloud["account"]["sendConfirmCode"]>(done),
    sendResetCode: vi.fn<Cloud["account"]["sendResetCode"]>(done),
    setNewPassword: vi.fn<Cloud["account"]["setNewPassword"]>(signedIn),
    signOut: vi.fn<Cloud["account"]["signOut"]>(async () => {
      listener(null);
      return ok(undefined);
    }),
    onChange: (next: typeof listener) => {
      listener = next;
      return () => {};
    },
  };
  const connection = {
    check: vi.fn<Cloud["connection"]["check"]>(async () => ok(state)),
    putOnline: vi.fn<Cloud["connection"]["putOnline"]>(done),
    join: vi.fn<Cloud["connection"]["join"]>(async () => ok(state)),
    addRecords: vi.fn<Cloud["connection"]["addRecords"]>(done),
    leaveRecords: vi.fn<Cloud["connection"]["leaveRecords"]>(async () => ok({ kind: "ready" })),
  };
  const sync = {
    now: vi.fn(async () => {}),
    soon: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
    state: () => quiet,
    subscribe: () => () => {},
  } satisfies Cloud["sync"];
  const fetchPhoto = vi.fn<Cloud["fetchPhoto"]>(async () =>
    err({ code: "not-found", messageKey: "errors:files.notSent", context: "test" }),
  );
  const seen: SyncProgress = { records: 0, photos: 0, problems: [], finishedAt: null, ...progress };
  const watched = {
    watch: (listener: (progress: SyncProgress) => void) => {
      listener(seen);
      return () => {};
    },
    tryAgain: vi.fn(async () => {}),
  } satisfies Cloud["progress"];
  return { account, connection, sync, fetchPhoto, progress: watched };
}
