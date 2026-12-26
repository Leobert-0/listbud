import type { Repositories } from "@listbud/data";
import type { QueryClient } from "@tanstack/react-query";
import { redirect } from "@tanstack/react-router";
import { useSession } from "@/stores/session";
import { currentUserQuery, findCurrentMember, membersQuery } from "./queries";

export type RouterContext = { queryClient: QueryClient; repositories: Repositories; isSample: boolean };

/** For the beforeLoad of the add, edit, pay and capture routes. The server refuses a viewer's change as well. */
export async function requireEditor({ context }: { context: RouterContext }): Promise<void> {
  const members = await context.queryClient.ensureQueryData(membersQuery(context.repositories));
  const userId = await context.queryClient.ensureQueryData(currentUserQuery(context.repositories));
  if (findCurrentMember(members, userId, useSession.getState().sampleRole)?.role === "viewer") {
    throw redirect({ to: "/", replace: true });
  }
}
