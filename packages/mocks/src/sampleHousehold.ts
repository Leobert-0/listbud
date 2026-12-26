import { addMonths, type Budget, type Household, type LocalDate, type Member } from "@listbud/domain";
import { createSampleBills } from "./bills";
import { createSampleConflicts } from "./conflicts";
import { createSampleExpenses, GROCERIES_BUDGET } from "./expenses";
import { createRandom } from "./random";
import { createSampleReceipts } from "./receipts";
import { HOUSEHOLD_ID, LIZA, MARCO, momentOn, NENA, sampleId, syncedOn } from "./records";

/** Dates are counted from today, so the overdue bill is always overdue. The same seed gives the same records. */
export type SampleSeed = { seed: number; today: LocalDate };
export type SampleHousehold = ReturnType<typeof createSampleHousehold>;

/** The Reyes household. Everything about it is invented. Item 61 in build-plan.md has its story of six months. */
export function createSampleHousehold({ seed, today }: SampleSeed) {
  const startedOn = addMonths(today, -6);
  const household: Household = { id: HOUSEHOLD_ID, name: "Reyes household", currency: "PHP", createdBy: LIZA };
  const member = (userId: string, displayName: string, role: Member["role"]): Member => ({
    householdId: HOUSEHOLD_ID,
    userId,
    displayName,
    role,
    joinedAt: momentOn(startedOn),
  });
  const budgets: Budget[] = [
    {
      id: sampleId("G", 1),
      categoryId: "groceries",
      fromMonth: startedOn.slice(0, 7),
      amountCentavos: GROCERIES_BUDGET,
      ...syncedOn(startedOn),
    },
  ];

  const bills = createSampleBills(today);
  const expenses = createSampleExpenses(createRandom(seed), today);
  return {
    household,
    members: [member(LIZA, "Liza", "owner"), member(MARCO, "Marco", "member"), member(NENA, "Nena", "viewer")],
    budgets,
    expenses,
    conflicts: createSampleConflicts(expenses),
    ...bills,
    ...createSampleReceipts({ ...bills, expenses, today }),
  };
}
