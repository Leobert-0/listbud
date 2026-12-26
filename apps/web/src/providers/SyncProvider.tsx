import type { ListBudDb } from "@listbud/data";
import { type Cloud, createCloud } from "@listbud/sync";
import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import { copyReceiptFiles } from "@/lib/copyReceiptFiles";
import { createMissingCloud, createSampleCloud } from "@/lib/standInClouds";
import { supabase } from "@/lib/supabase";
import { useSession } from "@/stores/session";
import { useReceiptFiles } from "./DataProvider";

type CloudContextValue = Cloud & {
  /** False when this build has no project. Then nothing in the app offers an account. */
  isAvailable: boolean;
};
const CloudContext = createContext<CloudContextValue | null>(null);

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
  const [value] = useState((): CloudContextValue => {
    if (cloud) return { ...cloud, isAvailable: true };
    if (!db) return { ...createSampleCloud(), isAvailable: true };
    if (!supabase) return { ...createMissingCloud(), isAvailable: false };
    const copyPhoto = (from: string, to: string) => copyReceiptFiles(files, from, to);
    return { ...createCloud({ supabase, db, copyPhoto }), isAvailable: true };
  });
  useEffect(() => value.account.onChange(useSession.getState().setAccount), [value]);
  return <CloudContext value={value}>{children}</CloudContext>;
}

export function useCloud(): CloudContextValue {
  const value = useContext(CloudContext);
  if (!value) throw new Error("useCloud needs a SyncProvider above it");
  return value;
}
