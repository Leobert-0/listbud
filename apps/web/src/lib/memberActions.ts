import type { AppError, Member, Result, Role } from "@listbud/domain";
import type { ConnectionState } from "@listbud/sync";
import { toast } from "@listbud/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useReceiptFiles, useRepositories } from "@/providers/DataProvider";
import { useCloud } from "@/providers/SyncProvider";
import { deleteLeftOverFiles } from "./receiptFiles";
import { useOpenConnection } from "./useAfterSignIn";

/** What an owner does with the people in the household. Says how it went. */
export function useMemberActions() {
  const { t } = useTranslation(["household", "errors"]);
  const { members } = useCloud();
  const report = (result: Result<void>, done: string) => {
    if (result.ok) toast(done);
    else toast.error(t(result.error.messageKey));
  };
  return {
    setRole: async ({ userId, displayName }: Member, role: Role) =>
      report(await members.setRole(userId, role), t(`done.${role}`, { name: displayName })),
    remove: async ({ userId, displayName }: Member) =>
      report(await members.remove(userId), t("done.removed", { name: displayName })),
  };
}

/** Goes away from the household on this device: the photos too, and then to what the account has left. */
export function useGoAway(how: "leave" | "acceptRemoval") {
  const { members } = useCloud();
  const files = useReceiptFiles();
  const { receipts } = useRepositories();
  const open = useOpenConnection();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AppError | null>(null);
  const go = async () => {
    setBusy(true);
    const state: Result<ConnectionState> = await members[how]();
    setBusy(false);
    setError(state.ok ? null : state.error);
    if (!state.ok) return;
    void deleteLeftOverFiles({ files, receipts }, new Date());
    open(state.data);
  };
  return { busy, error, go };
}
