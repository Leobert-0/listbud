import { createContext, type ReactNode, useContext } from "react";
import type { DataMode } from "@/lib/appEnv";

const DataModeContext = createContext<DataMode>("sample");

/** Placeholder until item 06 adds the repositories. It only carries the mode. */
export function DataProvider({ mode, children }: { mode: DataMode; children: ReactNode }) {
  return <DataModeContext value={mode}>{children}</DataModeContext>;
}

export function useDataMode(): DataMode {
  return useContext(DataModeContext);
}
