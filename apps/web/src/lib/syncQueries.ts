import type { ConflictRepository, SyncProgress } from "@listbud/data";
import type { SyncState } from "@listbud/sync";
import { toast } from "@listbud/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { useRepositories } from "@/providers/DataProvider";
import { useCloud } from "@/providers/SyncProvider";
import { queryKeys, unwrap } from "./queries";

/** Whether a run is busy, and how the last one ended. */
export function useSyncState(): SyncState {
  const { sync } = useCloud();
  return useSyncExternalStore(sync.subscribe, sync.state);
}

/** What waits on this device. Undefined while it is counted. */
export function useSyncProgress(): SyncProgress | undefined {
  const { progress } = useCloud();
  const [seen, setSeen] = useState<SyncProgress>();
  useEffect(() => progress.watch(setSeen), [progress]);
  return seen;
}

export function useConflicts() {
  const { conflicts } = useRepositories();
  return useQuery({ queryKey: queryKeys.conflicts, queryFn: async () => unwrap(await conflicts.list()) });
}

export function useSettleConflict() {
  const { t } = useTranslation(["sync", "errors"]);
  const { conflicts } = useRepositories();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, choice }: { id: string; choice: Exclude<keyof ConflictRepository, "list"> }) =>
      unwrap(await conflicts[choice](id)),
    onSuccess: async () => {
      // The other version can be of any kind of record.
      await queryClient.invalidateQueries();
      toast(t("conflict.settled"));
    },
    onError: (error) => toast.error(t(error.messageKey)),
  });
}

/** Says at once that two people changed the same record. Nobody would look for it on a screen they never open. */
export function useConflictNotice(): void {
  const { t } = useTranslation("sync");
  const navigate = useNavigate();
  const count = useConflicts().data?.length;
  const before = useRef<number>(undefined);
  useEffect(() => {
    if (count === undefined) return;
    if (before.current !== undefined && count > before.current) {
      toast(t("conflict.notice"), {
        action: { label: t("conflict.compare"), onClick: () => void navigate({ to: "/sync" }) },
      });
    }
    before.current = count;
  }, [count, navigate, t]);
}
