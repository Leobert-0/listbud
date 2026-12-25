import { householdInputSchema, newId, ok } from "@listbud/domain";
import type { HouseholdRepository, MemberRepository } from "../repositories";
import type { SampleStore } from "../sample/sampleStore";
import { validate } from "../validate";

export function createSampleHouseholds({ current }: SampleStore): HouseholdRepository {
  return {
    current: async () => ok(current.household),
    /** The new household starts empty, because every other list shows the current household only. */
    async create(input) {
      const checked = validate(householdInputSchema, input, "[data/sample.households.create]");
      if (!checked.ok) return checked;
      const { name, displayName } = checked.data;
      const id = newId();
      const joinedAt = new Date().toISOString();
      current.household = { id, name, currency: "PHP", createdBy: null };
      current.members = [{ householdId: id, userId: newId(), displayName, role: "owner", joinedAt }];
      return ok(current.household);
    },
  };
}

export function createSampleMembers({ current }: SampleStore): MemberRepository {
  return { list: async () => ok(current.members) };
}
