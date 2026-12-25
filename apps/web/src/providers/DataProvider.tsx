import { createSampleRepositories, type Repositories } from "@listbud/data";
import type { FileStore } from "@listbud/device";
import { todayInManila } from "@listbud/domain";
import { createContext, type ReactNode, useContext, useState } from "react";
import type { DataMode } from "@/lib/appEnv";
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

type Props = { mode: DataMode; children: ReactNode };

export function DataProvider({ mode, children }: Props) {
  const { files } = useDevice();
  const [data] = useState(() => createData(mode, files));
  return <DataContext value={data}>{children}</DataContext>;
}

function useData(): DataContextValue {
  const data = useContext(DataContext);
  if (!data) throw new Error("useRepositories needs a DataProvider above it");
  return data;
}

export const useRepositories = (): Repositories => useData().repositories;
export const useReceiptFiles = (): FileStore => useData().files;

function createData(mode: DataMode, files: FileStore): DataContextValue {
  if (mode === "local") throw new Error("VITE_DATA_MODE=local arrives with item 22");
  const seed = { seed: SAMPLE_SEED, today: todayInManila(new Date()) };
  return { repositories: createSampleRepositories(seed), files: withSampleImages(files, seed) };
}
