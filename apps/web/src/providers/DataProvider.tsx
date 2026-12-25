import { createSampleRepositories, type Repositories } from "@listbud/data";
import { todayInManila } from "@listbud/domain";
import { createContext, type ReactNode, useContext, useState } from "react";
import type { DataMode } from "@/lib/appEnv";

/** The same household every time. Its dates are counted from today. */
const SAMPLE_SEED = 1;

const RepositoriesContext = createContext<Repositories | null>(null);

export function DataProvider({ mode, children }: { mode: DataMode; children: ReactNode }) {
  const [repositories] = useState(() => createRepositories(mode));
  return <RepositoriesContext value={repositories}>{children}</RepositoriesContext>;
}

export function useRepositories(): Repositories {
  const repositories = useContext(RepositoriesContext);
  if (!repositories) throw new Error("useRepositories needs a DataProvider above it");
  return repositories;
}

function createRepositories(mode: DataMode): Repositories {
  if (mode === "local") throw new Error("VITE_DATA_MODE=local arrives with item 22");
  return createSampleRepositories({ seed: SAMPLE_SEED, today: todayInManila(new Date()) });
}
