import { err, ok } from "@listbud/domain";
import type { Cloud, SyncRunner, SyncState } from "@listbud/sync";
import { useSession } from "@/stores/session";

/** Nothing to send and nothing to read. */
const quiet: SyncState = { running: false, finishedAt: null, error: null };
const progress: Cloud["progress"] = {
  watch(listener) {
    listener({ records: 0, photos: 0, problems: [], finishedAt: new Date().toISOString(), removed: false });
    return () => {};
  },
  tryAgain: async () => {},
};
const idle: SyncRunner = {
  now: async () => {},
  soon: () => {},
  start: () => {},
  stop: () => {},
  state: () => quiet,
  subscribe: () => () => {},
};

const notHere = err({ code: "not-found", messageKey: "errors:files.missing", context: "[web/cloud]" });

/** For the sample household: any email, password and code work. Joining makes the person the sample member. */
export function createSampleCloud(): Cloud {
  let hasHousehold = true;
  const signIn = (email: string) => {
    useSession.getState().setAccount({ userId: "sample", email });
    return ok(undefined);
  };
  const ready = async () => ok({ kind: "ready" } as const);
  return {
    sync: idle,
    progress,
    fetchPhoto: async () => notHere,
    supportsOnlineAsk: false,
    ask: async () => notHere,
    account: {
      signIn: async ({ email }) => signIn(email),
      async createAccount({ email }) {
        hasHousehold = false;
        signIn(email);
        return ok("signed-in");
      },
      confirm: async ({ email }) => signIn(email),
      sendConfirmCode: async () => ok(undefined),
      sendResetCode: async () => ok(undefined),
      setNewPassword: async ({ email }) => signIn(email),
      async signOut() {
        useSession.getState().setAccount(null);
        return ok(undefined);
      },
      onChange: () => () => {},
    },
    // The sample people do not change, so nothing may say that they did.
    members: { ...noMembers, invite: async () => ok("K7M2P9X4QR") },
    connection: {
      check: async () => ok({ kind: hasHousehold ? "ready" : "empty" } as const),
      putOnline: async () => ok(undefined),
      addRecords: async () => ok(undefined),
      leaveRecords: ready,
      async join() {
        useSession.getState().setSampleRole("member");
        return ready();
      },
    },
  };
}

const refuse = async () =>
  err({ code: "not-signed-in", messageKey: "errors:account.notReady", context: "[web/cloud]" });
const noMembers: Cloud["members"] = {
  invite: refuse,
  setRole: refuse,
  remove: refuse,
  leave: refuse,
  acceptRemoval: refuse,
};

/** Without a project nobody may believe that they signed in or joined. */
export function createMissingCloud(): Cloud {
  return {
    sync: idle,
    progress,
    members: noMembers,
    fetchPhoto: async () => notHere,
    supportsOnlineAsk: false,
    ask: async () => notHere,
    account: {
      signIn: refuse,
      createAccount: refuse,
      confirm: refuse,
      sendConfirmCode: refuse,
      sendResetCode: refuse,
      setNewPassword: refuse,
      signOut: refuse,
      onChange: () => () => {},
    },
    connection: { check: refuse, putOnline: refuse, addRecords: refuse, leaveRecords: refuse, join: refuse },
  };
}
