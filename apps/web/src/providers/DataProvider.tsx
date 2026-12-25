import { createLocalRepositories, createSampleRepositories, type ListBudDb, type Repositories } from "@listbud/data";
import type { FileStore } from "@listbud/device";
import { todayInManila } from "@listbud/domain";
import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import { withSampleImages } from "@/lib/sampleImages";
import { useDevice } from "./DeviceProvider";

/** The same household every time. Its dates are counted from today. */
const SAMPLE_SEED = 1;

type DataContextValue = {
  repositories: Repositories;
  /** The receipt photos, by the ID of their receipt. */
  files: FileStore;
};

const DataContext = createContext<DataContextValue | null>(null);

type Props = {
  /** The records on this device. Without it, the invented sample household. */
  db?: ListBudDb | undefined;
  children: ReactNode;
};

export function DataProvider({ db, children }: Props) {
  const { files, system } = useDevice();
  const [data] = useState(() => createData(db, files));
  useEffect(() => {
    if (db) void system.keepRecords();
  }, [db, system]);
  return <DataContext value={data}>{children}</DataContext>;
}

function useData(): DataContextValue {
  const data = useContext(DataContext);
  if (!data) throw new Error("useRepositories needs a DataProvider above it");
  return data;
}

export const useRepositories = (): Repositories => useData().repositories;
export const useReceiptFiles = (): FileStore => useData().files;

function createData(db: ListBudDb | undefined, files: FileStore): DataContextValue {
  if (db) return { repositories: createLocalRepositories(db), files };
  const seed = { seed: SAMPLE_SEED, today: todayInManila(new Date()) };
  return { repositories: createSampleRepositories(seed), files: withSampleImages(files, seed) };
}
