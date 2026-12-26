import type { ListBudDb } from "@listbud/data";
import { type Cloud, createCloud } from "@listbud/sync";
import { useQueryClient } from "@tanstack/react-query";
import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import { appEnv } from "@/lib/appEnv";
import { createPhotoStore } from "@/lib/photoStore";
import { createMissingCloud, createSampleCloud } from "@/lib/standInClouds";
import { supabase } from "@/lib/supabase";
import { useSyncRuns } from "@/lib/useSyncRuns";
import { usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";
import { useReceiptFiles } from "./DataProvider";
import { useDevice } from "./DeviceProvider";

type CloudContextValue = Cloud & {
  /** False when this build has no project. Then nothing in the app offers an account. */
  isAvailable: boolean;
};
const CloudContext = createContext<CloudContextValue | null>(null);

/** What the phone allows and what the account has do not change when a record does. */
const isAboutRecords = ({ queryKey: [kind] }: { queryKey: readonly unknown[] }) =>
  kind !== "device" && kind !== "connection";

type Props = {
  /** The records on this device. Without it, the sample household. */
  db?: ListBudDb | undefined;
  /** For tests. */
  cloud?: Cloud | undefined;
  children: ReactNode;
};

/** The account, and what connects the records on this device to it. */
export function SyncProvider({ db, cloud, children }: Props) {
  const files = useReceiptFiles();
  const queryClient = useQueryClient();
  const { network } = useDevice();
  const [value] = useState((): CloudContextValue => {
    if (cloud) return { ...cloud, isAvailable: true };
    if (appEnv.publicDemo) return { ...createMissingCloud(), isAvailable: false };
    if (!db) return { ...createSampleCloud(), isAvailable: true };
    if (!supabase) return { ...createMissingCloud(), isAvailable: false };
    const photos = createPhotoStore(files);
    const mayUpload = async () => {
      if (!usePreferences.getState().uploadOnWifiOnly) return true;
      const state = await network.current();
      return state.ok && state.data.connection !== "cellular";
    };
    const onChanged = () => void queryClient.invalidateQueries({ predicate: isAboutRecords });
    return { ...createCloud({ supabase, db, photos, mayUpload, onChanged }), isAvailable: true };
  });
  useEffect(() => value.account.onChange(useSession.getState().setAccount), [value]);
  useSyncRuns(value.sync);
  return <CloudContext value={value}>{children}</CloudContext>;
}

export function useCloud(): CloudContextValue {
  const value = useContext(CloudContext);
  if (!value) throw new Error("useCloud needs a SyncProvider above it");
  return value;
}
