import { type AccountInput, err, ok, type Result } from "@listbud/domain";
import type { AuthError, SupabaseClient } from "@supabase/supabase-js";
import { isOffline, toAppError } from "./errors";

export type Account = { userId: string; email: string };

/** Accounts live on the server, so everything except signing out needs a connection. */
export type AccountClient = {
  signIn(input: AccountInput): Promise<Result<void>>;
  /** "confirm": the person has to type the code from the email first. */
  createAccount(input: AccountInput): Promise<Result<"signed-in" | "confirm">>;
  confirm(input: { email: string; code: string }): Promise<Result<void>>;
  sendConfirmCode(email: string): Promise<Result<void>>;
  /** Succeeds for an unknown address too, so nobody can find out who has an account. */
  sendResetCode(email: string): Promise<Result<void>>;
  setNewPassword(input: { email: string; code: string; password: string }): Promise<Result<void>>;
  /** Only on this device, and also without a connection. The records stay. */
  signOut(): Promise<Result<void>>;
  /** Tells at once who is signed in, and again after every change. Returns how to stop. */
  onChange(listener: (account: Account | null) => void): () => void;
};

export function createAccountClient({ auth }: Pick<SupabaseClient, "auth">): AccountClient {
  const answer = async (context: string, request: Promise<{ error: AuthError | null }>): Promise<Result<void>> => {
    const { error } = await request;
    return error ? err(toAppError(error, context)) : ok(undefined);
  };

  return {
    signIn: (input) => answer("[sync/account.signIn]", auth.signInWithPassword(input)),

    async createAccount(input) {
      const context = "[sync/account.createAccount]";
      const { data, error } = await auth.signUp(input);
      if (error) return err(toAppError(error, context));
      if (data.session) return ok("signed-in");
      // For an address that has an account the server answers as if it were new, but without an identity.
      if (data.user?.identities?.length === 0) {
        return err({ code: "conflict", messageKey: "errors:account.exists", context });
      }
      return ok("confirm");
    },

    confirm: ({ email, code }) =>
      answer("[sync/account.confirm]", auth.verifyOtp({ email, token: code, type: "email" })),
    sendConfirmCode: (email) => answer("[sync/account.sendConfirmCode]", auth.resend({ email, type: "signup" })),
    sendResetCode: (email) => answer("[sync/account.sendResetCode]", auth.resetPasswordForEmail(email)),

    async setNewPassword({ email, code, password }) {
      const context = "[sync/account.setNewPassword]";
      // The code signs the person in. A second try after a refused password must not ask for a new code.
      const { data } = await auth.getSession();
      if (data.session?.user.email?.toLowerCase() !== email.toLowerCase()) {
        const { error } = await auth.verifyOtp({ email, token: code, type: "recovery" });
        if (error) return err(toAppError(error, context));
      }
      return answer(context, auth.updateUser({ password }));
    },

    async signOut() {
      const { error } = await auth.signOut({ scope: "local" });
      // Without a connection the session on this device is gone all the same. Only the server was not told.
      return error && !isOffline(error) ? err(toAppError(error, "[sync/account.signOut]")) : ok(undefined);
    },

    onChange(listener) {
      const { data } = auth.onAuthStateChange((_, session) => {
        listener(session && { userId: session.user.id, email: session.user.email ?? "" });
      });
      return () => data.subscription.unsubscribe();
    },
  };
}
