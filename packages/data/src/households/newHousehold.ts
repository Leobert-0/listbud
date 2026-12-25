import {
  type Household,
  type HouseholdInput,
  householdInputSchema,
  type Member,
  newId,
  ok,
  type Result,
} from "@listbud/domain";
import { validate } from "../validate";

/** Whoever makes a household owns it. */
export function newHousehold(input: HouseholdInput, context: string): Result<{ household: Household; owner: Member }> {
  const checked = validate(householdInputSchema, input, context);
  if (!checked.ok) return checked;
  const { name, displayName } = checked.data;
  const id = newId();
  const joinedAt = new Date().toISOString();
  return ok({
    household: { id, name, currency: "PHP", createdBy: null },
    owner: { householdId: id, userId: newId(), displayName, role: "owner", joinedAt },
  });
}
