import {
  addDays,
  daysBetween,
  formatLocalDate,
  formatPesos,
  formatPesosShort,
  parsePesos,
  splitPesos,
} from "@listbud/domain";
import type { DomainHelpers } from "@listbud/ui";

/** For DomainHelpersProvider. The design system may not import these itself. */
export const domainHelpers: DomainHelpers = {
  addDays,
  daysBetween,
  formatLocalDate,
  formatPesos,
  formatPesosShort,
  parsePesos,
  splitPesos,
};
