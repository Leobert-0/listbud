import type { Result } from "@listbud/domain";
import type { ConnectionState } from "@listbud/sync";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useCloud } from "@/providers/SyncProvider";
import { useHousehold } from "./queries";
import { useFinishSetup } from "./useFinishSetup";

/** Opens what belongs to a state: Home, the choice about the records on this device, or the household setup. */
export function useOpenConnection(): (state: ConnectionState) => void {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const finishSetup = useFinishSetup();
  return ({ kind }) => {
    // Everything in the cache can belong to the household before. What stays on the screen reads again, so that the
    // reminders of that household go too. Clearing the cache would leave them.
    void queryClient.resetQueries();
    if (kind === "ready") finishSetup();
    else if (kind === "empty") void navigate({ to: "/welcome/household", replace: true });
    else void navigate({ to: "/sign-in/records", replace: true });
  };
}

/** After signing in: to the invite code when the person came for that, or else to what the account has. */
export function useAfterSignIn({ joining }: { joining: boolean }): () => Promise<Result<unknown>> {
  const { connection } = useCloud();
  const household = useHousehold();
  const navigate = useNavigate();
  const open = useOpenConnection();
  return async () => {
    if (joining) {
      const to = household.data ? "/sign-in/records" : "/welcome/household";
      await navigate({ to, search: { step: "join" }, replace: true });
      return { ok: true, data: undefined };
    }
    const state = await connection.check();
    if (state.ok) open(state.data);
    return state;
  };
}
