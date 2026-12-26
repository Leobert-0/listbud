import { ok } from "@listbud/domain";
import type { HouseholdRepository, MemberRepository } from "../repositories";
import type { SampleStore } from "../sample/sampleStore";
import { newHousehold } from "./newHousehold";

export function createSampleHouseholds({ current }: SampleStore): HouseholdRepository {
  return {
    current: async () => ok(current.household),
    /** The new household starts empty, because every other list shows the current household only. */
    async create(input) {
      const made = newHousehold(input, "[data/sample.households.create]");
      if (!made.ok) return made;
      current.household = made.data.household;
      current.members = [made.data.owner];
      return ok(current.household);
    },
  };
}

export function createSampleMembers({ current }: SampleStore): MemberRepository {
  return { list: async () => ok(current.members), currentUserId: async () => ok(null) };
}
