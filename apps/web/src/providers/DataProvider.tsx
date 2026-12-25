import {
  createLocalRepositories,
  createSampleRepositories,
  type ListBudDb,
  loadSampleHousehold,
  type Repositories,
} from "@listbud/data";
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
  /** For developers: puts the sample household in the real database. Null when all data is a sample already. */
  fillWithSample: (() => Promise<void>) | null;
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
export const useFillWithSample = () => useData().fillWithSample;
/** True when nothing is saved: every reload brings the invented household back. */
export const useIsSample = (): boolean => useData().fillWithSample === null;
export const useReceiptFiles = (): FileStore => useData().files;

function createData(db: ListBudDb | undefined, files: FileStore): DataContextValue {
  const seed = { seed: SAMPLE_SEED, today: todayInManila(new Date()) };
  if (db) {
    return { repositories: createLocalRepositories(db), files, fillWithSample: () => loadSampleHousehold(db, seed) };
  }
  return { repositories: createSampleRepositories(seed), files: withSampleImages(files, seed), fillWithSample: null };
}
