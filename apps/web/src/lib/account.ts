import { type AccountInput, type JoinInput, ok, type Result } from "@listbud/domain";
import { useSession } from "@/stores/session";

/** Accounts live on the server, so every call needs a connection. */
export type AccountAdapter = {
  signIn(input: AccountInput): Promise<Result<void>>;
  createAccount(input: AccountInput): Promise<Result<void>>;
  /** Succeeds for an unknown address too, so nobody can find out who has an account. */
  sendResetLink(email: string): Promise<Result<void>>;
  joinHousehold(input: JoinInput): Promise<Result<void>>;
};

/** Any email, password and code work. Joining makes the person the sample member. Item 47 adds the real one. */
function createSampleAccount(): AccountAdapter {
  const signIn = async () => {
    useSession.getState().setSignedIn(true);
    return ok(undefined);
  };
  return {
    signIn,
    createAccount: signIn,
    sendResetLink: async () => ok(undefined),
    async joinHousehold() {
      useSession.getState().setSampleRole("member");
      return ok(undefined);
    },
  };
}

export const account: AccountAdapter = createSampleAccount();
