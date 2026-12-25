import type * as Domain from "@listbud/domain";
import { createContext, type ReactNode, useContext } from "react";

/**
 * This package may import types from the domain, but no code (architecture.md, package graph).
 * The app passes the functions in, so there is still one peso formatter and one set of date rules.
 */
export type DomainHelpers = Pick<
  typeof Domain,
  "addDays" | "daysBetween" | "formatLocalDate" | "formatPesos" | "formatPesosShort" | "parsePesos" | "splitPesos"
>;

const HelpersContext = createContext<DomainHelpers | null>(null);

export function DomainHelpersProvider({ helpers, children }: { helpers: DomainHelpers; children: ReactNode }) {
  return <HelpersContext value={helpers}>{children}</HelpersContext>;
}

export function useDomainHelpers(): DomainHelpers {
  const helpers = useContext(HelpersContext);
  if (!helpers) throw new Error("DomainHelpersProvider is missing");
  return helpers;
}
